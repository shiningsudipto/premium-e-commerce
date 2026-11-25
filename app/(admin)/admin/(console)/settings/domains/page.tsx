import { redirect } from "next/navigation";

export default function SettingsDomainsRedirect() {
  redirect("/admin/domains");
}
