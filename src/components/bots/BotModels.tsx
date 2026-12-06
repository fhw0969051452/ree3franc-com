import { useMemo } from "react";
import { StudioPeople } from "./StudioPeople";
import { StudioEnvironment } from "./StudioEnvironment";
import { StudioDistrict } from "./StudioDistrict";
import { StudioCity } from "./StudioCity";
import { readStudioPalette, type StudioWorld, type StudioPalette } from "./studioPalette";

export type StudioPersona = "scout" | "architect" | "sentinel";
type PersonaProps = { active?: boolean; audioLinked?: boolean; crowdCount?: number; world?: StudioWorld; palette?: StudioPalette };

export function StudioPersonaScene({ persona, audioLinked = true, crowdCount = 40, world, palette: suppliedPalette }: PersonaProps & { persona: StudioPersona }) {
  const defaultPalette = useMemo(readStudioPalette, []);
  const palette = suppliedPalette ?? defaultPalette;
  const environment = world ?? (persona === "architect" ? "terrace" : persona === "sentinel" ? "garden" : "atrium");
  return <group>
    <StudioEnvironment world={environment} palette={palette} audioLinked={audioLinked} />
    <StudioCity palette={palette} />
    <StudioDistrict palette={palette} />
    <StudioPeople count={crowdCount} palette={palette} audioLinked={audioLinked} living />
  </group>;
}

export const ScoutGuide = (props: PersonaProps) => <StudioPersonaScene persona="scout" {...props} />;
export const FlowArchitect = (props: PersonaProps) => <StudioPersonaScene persona="architect" {...props} />;
export const GateSentinel = (props: PersonaProps) => <StudioPersonaScene persona="sentinel" {...props} />;
export const LovaBot = ScoutGuide;
export const LovaAI = FlowArchitect;
export const LovaKingAI = GateSentinel;
export const LovaBotEnv = () => null;
export const LovaAIEnv = () => null;
export const LovaKingEnv = () => null;
