
"use client";

import { Button, Card } from "@heroui/react";
import { useRouter } from "next/navigation";

import { clearSession } from "@/lib/api/client";
import { useLogout } from "@/lib/api/auth";
import { Stack } from "@/components/ui/layout";
import { BodyText, PageTitle } from "@/components/ui/typography";

export default function AccountBlockedPage() {
  const router = useRouter();
  const logout = useLogout();

  const signOut = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        clearSession();
        router.replace("/login");
      },
    });
  };

  return (
    <Stack className="min-h-dvh items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-lg">
        <Card.Header className="items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-3xl text-danger">
            !
          </div>

          <Card.Title>
            <PageTitle className="text-2xl">
              Account temporarily blocked
            </PageTitle>
          </Card.Title>

          <Card.Description>
            Your virtual mailbox account is currently blocked.
          </Card.Description>
        </Card.Header>

        <Card.Content className="gap-4">
          <BodyText color="muted" className="text-center">
            Access to your virtual mailbox has been temporarily
            restricted. Your account and stored mail information
            have not been deleted.
          </BodyText>

          <BodyText className="text-center">
            Please contact our support team for assistance
            and information about restoring your access.
          </BodyText>

          <Button
            className="w-full"
            variant="secondary"
            onPress={signOut}
          >
            Sign out
          </Button>
        </Card.Content>
      </Card>
    </Stack>
  );
}
