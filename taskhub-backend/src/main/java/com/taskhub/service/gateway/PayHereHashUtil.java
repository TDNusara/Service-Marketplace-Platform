package com.taskhub.service.gateway;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Utility for PayHere Checkout MD5 hash generation and ITN (notify_url) signature verification.
 */
public final class PayHereHashUtil {

    private PayHereHashUtil() {
    }

    public static String md5Upper(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(digest.length * 2);
            for (byte b : digest) {
                hex.append(String.format("%02X", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("MD5 algorithm not available", e);
        }
    }

    public static String generateCheckoutHash(
            String merchantId,
            String orderId,
            String formattedAmount,
            String currency,
            String merchantSecret
    ) {
        String secretHash = md5Upper(merchantSecret);
        return md5Upper(merchantId + orderId + formattedAmount + currency + secretHash);
    }

    public static boolean verifyNotifySignature(
            String merchantId,
            String orderId,
            String payhereAmount,
            String payhereCurrency,
            String statusCode,
            String merchantSecret,
            String incomingMd5Sig
    ) {
        if (incomingMd5Sig == null || merchantSecret == null || merchantSecret.isBlank()) {
            return false;
        }
        String secretHash = md5Upper(merchantSecret);
        String expectedSig = md5Upper(merchantId + orderId + payhereAmount + payhereCurrency + statusCode + secretHash);
        return expectedSig.equalsIgnoreCase(incomingMd5Sig);
    }
}
