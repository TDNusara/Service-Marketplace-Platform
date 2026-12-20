package com.taskhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayHereCheckoutInitResponse {
    private boolean configured;
    private boolean sandbox;
    private String merchantId;
    private String returnUrl;
    private String cancelUrl;
    private String notifyUrl;
    private String orderId;
    private String items;
    private String currency;
    private String amount;
    private String hash;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String address;
    private String city;
    private String country;
    private String deliveryAddress;
    private String deliveryCity;
    private String deliveryCountry;
    private String custom1;
    private String custom2;
}
