'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { createCheckout, getBillingProfile } from '@/services/checkout/checkout.service';
import type { BillingDetails, CheckoutInput, CheckoutResult } from '@/types/commerce';

export function useBillingProfile(enabled = true) {
  return useQuery<BillingDetails | null>({
    queryKey: queryKeys.checkout.billingProfile,
    queryFn: getBillingProfile,
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useCheckout() {
  const queryClient = useQueryClient();
  return useMutation<CheckoutResult, unknown, CheckoutInput>({
    mutationFn: createCheckout,
    onSuccess: (result) => {
      // Cart may have been cleared server-side; refresh it.
      queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.checkout.billingProfile });
      if (result.order?.id) {
        queryClient.setQueryData(queryKeys.checkout.order(result.order.id), result.order);
      }
    },
  });
}
