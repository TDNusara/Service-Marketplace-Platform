package com.taskhub.entity.enums;

import java.util.EnumSet;
import java.util.Set;

public enum OrderStatus {
    PENDING,
    ASSIGNED,
    ACCEPTED,
    IN_PROGRESS,
    SUBMITTED,
    REVISION_REQUESTED,
    COMPLETED,
    CANCELLED;

    /**
     * Enforces valid state transitions according to the TaskHub order lifecycle.
     */
    public boolean canTransitionTo(OrderStatus next) {
        if (next == null || this == next) {
            return false;
        }

        return switch (this) {
            case PENDING -> EnumSet.of(ASSIGNED, CANCELLED).contains(next);
            case ASSIGNED -> EnumSet.of(ACCEPTED, PENDING, CANCELLED).contains(next);
            case ACCEPTED -> EnumSet.of(IN_PROGRESS, CANCELLED).contains(next);
            case IN_PROGRESS -> EnumSet.of(SUBMITTED, CANCELLED).contains(next);
            case SUBMITTED -> EnumSet.of(REVISION_REQUESTED, COMPLETED).contains(next);
            case REVISION_REQUESTED -> EnumSet.of(SUBMITTED, CANCELLED).contains(next);
            case COMPLETED, CANCELLED -> false; // Terminal states
        };
    }
}
