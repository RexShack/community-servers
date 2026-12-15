import Image from "next/image";
import logo from "../../public/logo.png";

/** Site logo: round GG Shard crystal badge, transparent background. */
export function Logo({ className = "" }: { className?: string }) {
  return <Image src={logo} alt="" aria-hidden="true" className={className} unoptimized />;
}
