import { EyeIcon, EyeOffIcon, KeyRound } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/lib/auth";
import { timeAgo } from "@/utils/time";
import { Controller, useForm } from "react-hook-form";
import { updatePasswordSchema } from "@/schema";
import type z from "zod";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Link } from "react-router";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { AnimatePresence, motion } from "framer-motion";
import type { SecurityContextState } from "./types";
import type { Message } from "@/types";
import { FormMessage } from "@/components/FormMessage";
import { cn } from "@/lib/utils";

type UpdatePasswordSchema = z.infer<typeof updatePasswordSchema>;

export function ManagePassword({
  activeSection,
  setActiveSection,
}: SecurityContextState) {
  const form = useForm<UpdatePasswordSchema>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(false);

  const { data: accounts, isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: () => authClient.listAccounts(),
  });
  const [message, setMessage] = useState<Message | null>(null);
  const credentialAccount = accounts?.data?.find(
    (acc) => acc.providerId === "credential",
  );

  const lastUpdated = credentialAccount?.updatedAt
    ? timeAgo(credentialAccount?.updatedAt)
    : "";

  if (isLoading) {
    return <Skeleton className="h-18 rounded-2xl" />;
  }

  const onSubmit = async (data: UpdatePasswordSchema) => {
    const { error } = await authClient.changePassword({
      newPassword: data.newPassword,
      currentPassword: data.currentPassword,
      revokeOtherSessions,
    });
    if (error) {
      setMessage({
        success: false,
        message:
          error.message ||
          "Couldn't update your password. Check your current password and try again.",
      });
    } else {
      form.reset();
      setMessage({ success: true, message: "Password updated successfully" });
    }
  };

  return (
    <div>
      <button
        type="button"
        aria-expanded={activeSection === "password"}
        aria-controls="manage-password-panel"
        className={cn(
          "w-full text-left cursor-pointer bg-card hover:bg-muted/50 active:bg-muted/70 transition-colors group flex items-center gap-4 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          activeSection === "password"
            ? "rounded-tl-2xl rounded-tr-2xl"
            : "rounded-2xl",
        )}
        onClick={() => {
          setActiveSection(activeSection === "password" ? null : "password");
          setMessage(null);
        }}
      >
        <div className="bg-muted p-2 rounded-full">
          <KeyRound size={18} className="text-muted-foreground stroke-2" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium">Password</p>
          <p className="text-xs text-muted-foreground">
            {lastUpdated || "Never"}
          </p>
        </div>
      </button>
      <AnimatePresence>
        {activeSection === "password" && (
          <motion.div
            id="manage-password-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ overflow: "hidden" }}
          >
            <motion.form
              // eslint-disable-next-line @typescript-eslint/no-misused-promises
              onSubmit={form.handleSubmit(onSubmit)}
              className="w-full bg-card border-t rounded-bl-2xl rounded-br-2xl p-4 flex flex-col gap-4"
            >
              <FieldGroup className="flex flex-col gap-6">
                <Controller
                  name="currentPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <div className="flex justify-between items-center">
                        <FieldLabel htmlFor="password">Password</FieldLabel>
                        <Link
                          to="/forgot-password"
                          className="text-xs text-right text-muted-foreground hover:text-foreground"
                        >
                          Forgot ?
                        </Link>
                      </div>
                      <InputGroup>
                        <InputGroupInput
                          {...field}
                          id="password"
                          type={showCurrentPassword ? "text" : "password"}
                          aria-invalid={fieldState.invalid}
                          autoComplete="off"
                        />
                        <InputGroupAddon align="inline-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setShowCurrentPassword(!showCurrentPassword)
                            }
                          >
                            {showCurrentPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </Button>
                        </InputGroupAddon>
                      </InputGroup>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="newPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="newPassword">
                        New password
                      </FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          {...field}
                          id="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          aria-invalid={fieldState.invalid}
                          autoComplete="off"
                        />
                        <InputGroupAddon align="inline-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowNewPassword(!showNewPassword)}
                          >
                            {showNewPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </Button>
                        </InputGroupAddon>
                      </InputGroup>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />

                <Controller
                  name="confirmNewPassword"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="confirmNewPassword">
                        Confirm new password
                      </FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          {...field}
                          id="confirmNewPassword"
                          type="password"
                          aria-invalid={fieldState.invalid}
                          autoComplete="off"
                        />
                      </InputGroup>
                      {fieldState.invalid && (
                        <FieldError errors={[fieldState.error]} />
                      )}
                    </Field>
                  )}
                />
                <Separator />
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="revoke-sessions"
                    checked={revokeOtherSessions}
                    onCheckedChange={(checked) =>
                      setRevokeOtherSessions(checked === true)
                    }
                    className="border-muted-foreground"
                  />
                  <label
                    htmlFor="revoke-sessions"
                    className="text-[12px] text-muted-foreground cursor-pointer select-none"
                  >
                    Sign out of all other devices
                  </label>
                </div>
              </FieldGroup>
              <FormMessage message={message} />
              <div className="flex gap-2 items-center justify-end">
                <Button
                  type="button"
                  className="py-5 cursor-pointer w-[25%]"
                  disabled={form.formState.isSubmitting}
                  variant="secondary"
                  onClick={() => {
                    form.reset();
                    setMessage(null);
                    setActiveSection(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="py-5 cursor-pointer w-[25%]"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? <Spinner /> : "Update"}
                </Button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
