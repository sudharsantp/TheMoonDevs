import Image from "next/image";
export default function Logo() {
  return (
    <a className="brand" href="#workspace" aria-label="The Moon Devs workspace">
      <Image src="/brand/themoondevs.svg" width={32} height={32} alt="" />
      <span>The Moon Devs</span>
    </a>
  );
}
