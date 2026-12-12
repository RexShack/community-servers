import Image from "next/image";
import logo from "../../public/logo.png";

/** Site logo: neon hexagon with a gamepad, transparent background. */
export function Logo({ className = "" }: { className?: string }) {
  return <Image src={logo} alt="" aria-hidden="true" className={className} unoptimized />;
}
