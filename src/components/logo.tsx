import Image from "next/image";
export default function Logo() {
  return (
    <a className="brand" href="#workspace" aria-label="MoonDraft workspace">
      <Image src="/brand/moondraft.svg" width={24} height={24} alt="" />
      MoonDraft
    </a>
  );
}
