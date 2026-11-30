
"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  isBlocked: boolean;
};

type StaffUsersResponse = {
  users: StaffUser[];
};

type UpdateBlockedResponse = {
  user: StaffUser;
  message: string;
};

type SetCustomerBlockedInput = {
  userId: string;
  isBlocked: boolean;
};

async function fetchStaffUsers(): Promise<StaffUsersResponse> {
  return apiFetch<StaffUsersResponse>("/api/staff/users", {
    auth: true,
  });
}

export function useStaffUsers() {
  return useQuery({
    queryKey: ["staff", "users"],
    queryFn: fetchStaffUsers,
  });
}

async function setCustomerBlocked({
  userId,
  isBlocked,
}: SetCustomerBlockedInput): Promise<UpdateBlockedResponse> {
  return apiFetch<UpdateBlockedResponse>("/api/staff/users", {
    method: "PATCH",
    auth: true,
    body: {
      userId,
      isBlocked,
    },
  });
}

export function useSetCustomerBlocked() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setCustomerBlocked,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["staff", "users"],
      });

      queryClient.invalidateQueries({
        queryKey: ["admin", "users"],
      });
    },
  });
}
