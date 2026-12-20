import SiteHeader from "../components/SiteHeader";
import LoginClient from "./LoginClient";

type PageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function IngresarPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const requested = params.next ?? "";
  const next =
    requested.startsWith("/") &&
    !requested.startsWith("//") &&
    requested !== "/ingresar"
      ? requested
      : "/cuenta";

  return (
    <>
      <SiteHeader />
      <LoginClient next={next} />
    </>
  );
}
