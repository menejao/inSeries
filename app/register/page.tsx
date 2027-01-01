import { AuthForm } from "@/components/auth/auth-form";
import { TrackEvent } from "@/components/product-analytics/track-event";

export default function RegisterPage() {
  return (
    <>
      <TrackEvent name="register_started" />
      <AuthForm mode="register" />
    </>
  );
}
