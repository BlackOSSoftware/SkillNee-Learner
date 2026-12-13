'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifySessionEstablished } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import {
  fetchMe,
  forgotPassword,
  login,
  logout,
  register,
  resendVerification,
  resetPassword,
  updateProfile,
  verifyEmail,
} from '@/services/auth/auth.service';
import { isVerificationRequired } from '@/types/auth';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
  VerifyEmailInput,
} from '@/types/auth';

/** Current authenticated user. 401s are handled by the axios refresh interceptor. */
export function useMe(enabled = true) {
  return useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: fetchMe,
    enabled,
    staleTime: 60_000,
    // One extra retry after axios-level retries — handles longer backend cold starts.
    retry: 1,
    retryDelay: 2000,
  });
}

/** PUT /auth/me — refreshes the shared auth.me cache so every screen sees the update. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateProfile(input),
    onSuccess: (user) => {
      queryClient.setQueryData(queryKeys.auth.me, user);
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.auth.me, session.user);
      notifySessionEstablished();
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInput) => register(input),
    onSuccess: (result) => {
      // Only a full AuthSession means the account was created + logged in.
      if (!isVerificationRequired(result)) {
        queryClient.setQueryData(queryKeys.auth.me, result.user);
        notifySessionEstablished();
      }
    },
  });
}

/** Step 2 of registration — verifies the emailed OTP and starts the session. */
export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: VerifyEmailInput) => verifyEmail(input),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.auth.me, session.user);
      notifySessionEstablished();
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (email: string) => resendVerification(email),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      // Always clear private cached data, even if the API call fails.
      queryClient.clear();
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => forgotPassword(input),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: ResetPasswordInput) => resetPassword(input),
  });
}
