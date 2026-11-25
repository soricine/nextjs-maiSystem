
"use client";

import { Button, Card, Spinner } from "@heroui/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { Stack } from "@/components/ui/layout";
import { BodyText, PageTitle } from "@/components/ui/typography";
import { useMe, useLogout } from "@/lib/api/auth";
import {
  useStaffUsers,
  useSetCustomerBlocked,
} from "@/lib/api/staff";
import { clearSession } from "@/lib/api/client";

export default function StaffProfilePage() {
  const router = useRouter();

  const me = useMe();
  const users = useStaffUsers();
  const logout = useLogout();
  const setCustomerBlocked = useSetCustomerBlocked();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        clearSession();
        router.replace("/login");
      },
    });
  };

  const handleBlockToggle = (userId: string, isBlocked: boolean) => {
    const action = isBlocked ? "unblock" : "block";

    if (!window.confirm(`Are you sure you want to ${action} this customer?`)) {
      return;
    }

    setCustomerBlocked.mutate({
      userId,
      isBlocked: !isBlocked,
    });
  };

  if (users.isLoading) {
    return (
      <Stack className="gap-8">
        <PageTitle className="text-3xl">Profile</PageTitle>
        <Card>
          <Card.Content className="flex justify-center py-10">
            <Spinner size="lg" aria-label="Loading users" />
          </Card.Content>
        </Card>
      </Stack>
    );
  }

  if (users.isError) {
    return (
      <Stack className="gap-8">
        <div className="flex items-start justify-between gap-4">
          <PageTitle className="text-3xl">Profile</PageTitle>
          <Button
            
            onPress={handleLogout}
            isDisabled={logout.isPending}
          >
            {logout.isPending ? "Signing out..." : "Sign out"}
          </Button>
        </div>

        <Card>
          <Card.Header>
            <Card.Title>Users</Card.Title>
            <Card.Description>
              Unable to load users.
            </Card.Description>
          </Card.Header>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack className="gap-8">
      <div className="flex items-start justify-between gap-4">
        <Stack className="gap-2">
          <PageTitle className="text-3xl">Profile</PageTitle>
          <BodyText color="muted">
            Manage your staff profile.
          </BodyText>
        </Stack>

        <Button
          
          onPress={handleLogout}
          isDisabled={logout.isPending}
        >
          {logout.isPending ? "Signing out..." : "Sign out"}
        </Button>
      </div>

      <Card>
        <Card.Header>
          <Card.Title>Account information</Card.Title>
        </Card.Header>

        <Card.Content>
          <Stack className="gap-2">
            <p><strong>Name:</strong> {me.data?.name}</p>
            <p><strong>Email:</strong> {me.data?.email}</p>
            <p><strong>Role:</strong> {me.data?.role}</p>
          </Stack>
        </Card.Content>
      </Card>

      <Card>
        <Card.Header>
          <Card.Title>Users</Card.Title>
          <Card.Description>
            Manage registered customer accounts and their access.
          </Card.Description>
        </Card.Header>

        <Card.Content>
          {users.data?.users.length === 0 ? (
            <BodyText color="muted">No users found.</BodyText>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {users.data?.users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-4 py-3 font-medium">
                        {user.role === "CUSTOMER" ? (
                          <Link
                            href={`/staff/customers/${user.id}/edit`}
                            className="text-primary hover:underline"
                          >
                            {user.name}
                          </Link>
                        ) : (
                          user.name
                        )}
                      </td>

                      <td className="px-4 py-3">{user.email}</td>
                      <td className="px-4 py-3">{user.role}</td>

                      <td className="px-4 py-3">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-3">
                        {user.role === "CUSTOMER" ? (
                          user.isBlocked ? (
                            <span className="font-medium text-danger">
                              Blocked
                            </span>
                          ) : (
                            <span className="font-medium text-success">
                              Active
                            </span>
                          )
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {user.role === "CUSTOMER" && (
                          <Button
                            size="sm"
                            
                            variant="outline"
                            isDisabled={setCustomerBlocked.isPending}
                            onPress={() =>
                              handleBlockToggle(user.id, user.isBlocked)
                            }
                          >
                            {user.isBlocked ? "Unblock" : "Block"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {setCustomerBlocked.isError && (
            <BodyText color="muted">
              Unable to update customer status. Please try again.
            </BodyText>
          )}

          {setCustomerBlocked.isSuccess && (
            <BodyText color="muted">
              Customer account status updated successfully.
            </BodyText>
          )}
        </Card.Content>
      </Card>
    </Stack>
  );
}
