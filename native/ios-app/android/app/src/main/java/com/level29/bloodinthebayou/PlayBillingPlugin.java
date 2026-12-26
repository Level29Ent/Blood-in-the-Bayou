package com.level29.bloodinthebayou;

import androidx.annotation.NonNull;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Optional zero-pay-to-win cosmetic gear & supporter packs for Blood in the Bayou.
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final Set<String> ALLOWED_SKUS = new HashSet<>(Arrays.asList(
        "bayou_brass_lantern_skin",
        "creole_hunter_outfit_pack",
        "gold_cabin_emblem_pack",
        "level29_supporter_bundle"
    ));

    private BillingClient client;
    private final ConcurrentHashMap<String, ProductDetails> detailsCache = new ConcurrentHashMap<>();
    private PluginCall pendingPurchaseCall;

    private JSObject failure(String status, String error) {
        JSObject obj = new JSObject();
        obj.put("ok", false);
        obj.put("status", status);
        obj.put("error", error);
        return obj;
    }

    private BillingClient ensureClient() {
        if (client == null) {
            client = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(
                    PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
                )
                .build();
        }
        return client;
    }

    private void withReadyClient(PluginCall call, Runnable onReady) {
        getActivity().runOnUiThread(() -> {
            BillingClient c = ensureClient();
            if (c.isReady()) {
                onReady.run();
                return;
            }
            c.startConnection(new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(@NonNull BillingResult result) {
                    getActivity().runOnUiThread(() -> {
                        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                            onReady.run();
                        } else {
                            call.resolve(failure("unavailable", "Google Play Billing unavailable (code " + result.getResponseCode() + ")."));
                        }
                    });
                }

                @Override
                public void onBillingServiceDisconnected() {
                    // Will reconnect on next call
                }
            });
        });
    }

    @PluginMethod
    public void queryProducts(PluginCall call) {
        withReadyClient(call, () -> {
            List<QueryProductDetailsParams.Product> products = new ArrayList<>();
            for (String sku : ALLOWED_SKUS) {
                products.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(sku)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build());
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(products)
                .build();
            client.queryProductDetailsAsync(params, (result, list) -> {
                JSObject out = new JSObject();
                JSArray arr = new JSArray();
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) {
                    for (ProductDetails pd : list) {
                        detailsCache.put(pd.getProductId(), pd);
                        JSObject item = new JSObject();
                        item.put("productId", pd.getProductId());
                        item.put("title", pd.getTitle());
                        item.put("description", pd.getDescription());
                        if (pd.getOneTimePurchaseOfferDetails() != null) {
                            item.put("displayPrice", pd.getOneTimePurchaseOfferDetails().getFormattedPrice());
                        }
                        arr.put(item);
                    }
                    out.put("ok", true);
                    out.put("products", arr);
                } else {
                    out.put("ok", false);
                    out.put("products", arr);
                }
                call.resolve(out);
            });
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        final String productId = call.getString("productId", "");
        if (!ALLOWED_SKUS.contains(productId)) {
            call.resolve(failure("invalid_sku", "Unknown cosmetic pack."));
            return;
        }
        withReadyClient(call, () -> {
            ProductDetails pd = detailsCache.get(productId);
            if (pd == null) {
                List<QueryProductDetailsParams.Product> list = new ArrayList<>();
                list.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(productId)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build());
                client.queryProductDetailsAsync(
                    QueryProductDetailsParams.newBuilder().setProductList(list).build(),
                    (res, details) -> getActivity().runOnUiThread(() -> {
                        if (res.getResponseCode() == BillingClient.BillingResponseCode.OK && details != null && !details.isEmpty()) {
                            detailsCache.put(productId, details.get(0));
                            launchFlow(call, details.get(0));
                        } else {
                            call.resolve(failure("not_found", "Cosmetic pack unavailable on Play Store."));
                        }
                    })
                );
            } else {
                launchFlow(call, pd);
            }
        });
    }

    private void launchFlow(PluginCall call, ProductDetails pd) {
        pendingPurchaseCall = call;
        List<BillingFlowParams.ProductDetailsParams> flowProducts = new ArrayList<>();
        flowProducts.add(BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(pd)
            .build());
        BillingFlowParams params = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(flowProducts)
            .build();
        BillingResult r = client.launchBillingFlow(getActivity(), params);
        if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            pendingPurchaseCall = null;
            call.resolve(failure("launch_failed", "Unable to launch Google Play Billing flow."));
        }
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        if (call == null) return;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase p = purchases.get(0);
            JSObject out = new JSObject();
            out.put("ok", true);
            out.put("purchaseToken", p.getPurchaseToken());
            call.resolve(out);
        } else {
            call.resolve(failure("cancelled", "Purchase was not completed."));
        }
    }

    @PluginMethod
    public void finishPurchase(PluginCall call) {
        final String token = call.getString("purchaseToken", "");
        if (token == null || token.isEmpty()) {
            call.resolve(failure("missing_token", "Missing purchase token."));
            return;
        }
        withReadyClient(call, () -> {
            AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(token)
                .build();
            client.acknowledgePurchase(params, res -> {
                JSObject out = new JSObject();
                out.put("ok", res.getResponseCode() == BillingClient.BillingResponseCode.OK);
                call.resolve(out);
            });
        });
    }

    @PluginMethod
    public void restorePurchases(PluginCall call) {
        withReadyClient(call, () -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP)
                .build();
            client.queryPurchasesAsync(params, (res, purchases) -> {
                JSObject out = new JSObject();
                JSArray arr = new JSArray();
                if (res.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                    for (Purchase p : purchases) {
                        for (String sku : p.getProducts()) arr.put(sku);
                    }
                    out.put("ok", true);
                } else {
                    out.put("ok", false);
                }
                out.put("ownedSkus", arr);
                call.resolve(out);
            });
        });
    }
}
