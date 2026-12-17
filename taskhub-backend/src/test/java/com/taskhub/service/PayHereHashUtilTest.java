package com.taskhub.service;

import com.taskhub.service.gateway.PayHereHashUtil;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PayHereHashUtilTest {

    @Test
    @DisplayName("Should generate consistent uppercase MD5 PayHere checkout hash")
    void generateCheckoutHash_consistentUppercase() {
        String hash = PayHereHashUtil.generateCheckoutHash(
                "1211149",
                "ORD-1001",
                "25000.00",
                "LKR",
                "test_secret_key"
        );

        assertNotNull(hash);
        assertEquals(32, hash.length());
        assertEquals(hash.toUpperCase(), hash);
    }

    @Test
    @DisplayName("Should verify valid PayHere notify md5sig and reject tampered signatures")
    void verifyNotifySignature_validAndTampered() {
        String merchantId = "1211149";
        String orderId = "ORD-1001";
        String amount = "25000.00";
        String currency = "LKR";
        String statusCode = "2";
        String secret = "test_secret_key";

        String validSig = PayHereHashUtil.md5Upper(
                merchantId + orderId + amount + currency + statusCode + PayHereHashUtil.md5Upper(secret)
        );

        assertTrue(PayHereHashUtil.verifyNotifySignature(
                merchantId, orderId, amount, currency, statusCode, secret, validSig
        ));
        assertFalse(PayHereHashUtil.verifyNotifySignature(
                merchantId, orderId, "1.00", currency, statusCode, secret, validSig
        ));
    }
}
