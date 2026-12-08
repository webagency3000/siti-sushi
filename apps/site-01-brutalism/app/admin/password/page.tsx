import SetPassword from "@sushi/web/admin/password";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <SetPassword
      url={process.env.NEXT_PUBLIC_SUPABASE_URL!}
      publicKey={(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!}
    />
  );
}
