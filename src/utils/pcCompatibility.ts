import { ParsedRequirements } from '@/types/game';

export type GpuTier = 1 | 2 | 3 | 4 | 5;

export interface PcProfile {
  enabled: boolean;
  presetName: string;
  ramGB: number;
  gpuTier: GpuTier;
}

export const GPU_TIERS: { tier: GpuTier; label: string; examples: string }[] = [
  { tier: 1, label: 'Integrada / Básica', examples: 'Intel UHD, Vega 8, GT 1030' },
  { tier: 2, label: 'Entrada', examples: 'GTX 1050 Ti, GTX 1650, RX 570' },
  { tier: 3, label: 'Intermediária', examples: 'GTX 1060, RTX 2060, RX 580/6600' },
  { tier: 4, label: 'Avançada', examples: 'RTX 3060 Ti, RTX 4060, RX 6700 XT' },
  { tier: 5, label: 'Entusiasta', examples: 'RTX 4070+, RX 7800 XT+' },
];

export const PC_PRESETS: { id: string; name: string; ramGB: number; gpuTier: GpuTier; summary: string }[] = [
  { id: 'notebook', name: 'Notebook básico', ramGB: 8, gpuTier: 1, summary: '8 GB RAM · Vídeo integrado' },
  { id: 'entry', name: 'PC de entrada', ramGB: 8, gpuTier: 2, summary: '8 GB RAM · GTX 1650 / RX 570' },
  { id: 'mid', name: 'PC intermediário', ramGB: 16, gpuTier: 3, summary: '16 GB RAM · RTX 2060 / RX 6600' },
  { id: 'high', name: 'PC gamer avançado', ramGB: 32, gpuTier: 4, summary: '32 GB RAM · RTX 4060 / RX 6700 XT' },
];

export const DEFAULT_PC_PROFILE: PcProfile = {
  enabled: false,
  presetName: 'PC intermediário',
  ramGB: 16,
  gpuTier: 3,
};

function parseRamGB(ramText?: string): number | null {
  if (!ramText) return null;
  const gbMatch = ramText.match(/(\d+(?:[.,]\d+)?)\s*gb/i);
  if (gbMatch) return parseFloat(gbMatch[1].replace(',', '.'));
  const mbMatch = ramText.match(/(\d+)\s*mb/i);
  if (mbMatch) return parseFloat(mbMatch[1]) / 1024;
  return null;
}

function estimateRequiredGpuTier(gpuText?: string): GpuTier | null {
  if (!gpuText) return null;
  const g = gpuText.toLowerCase();

  // Tier 5 (Enthusiast)
  if (/\b(rtx\s*4080|rtx\s*4090|rtx\s*3090|rx\s*7900)\b/.test(g)) return 5;
  // Tier 4 (High)
  if (/\b(rtx\s*3070|rtx\s*3080|rtx\s*4060|rtx\s*4070|rtx\s*2080|rx\s*6700|rx\s*6800|rx\s*7700|rx\s*7800)\b/.test(g)) {
    return 4;
  }
  // Tier 3 (Mid)
  if (/\b(rtx\s*2060|rtx\s*2070|rtx\s*3060|gtx\s*1070|gtx\s*1080|gtx\s*1660|rx\s*5600|rx\s*5700|rx\s*6600|vega\s*56|vega\s*64)\b/.test(g)) {
    return 3;
  }
  // Tier 2 (Entry)
  if (/\b(gtx\s*960|gtx\s*970|gtx\s*980|gtx\s*1050|gtx\s*1060|gtx\s*1650|rx\s*470|rx\s*480|rx\s*570|rx\s*580|r9\s*290|r9\s*390)\b/.test(g)) {
    return 2;
  }
  // Tier 1 (Integrated / Legacy)
  if (/\b(intel\s*(hd|uhd|iris)|gtx\s*[4-7]\d\d|gt\s*\d+|radeon\s*hd|r7\s*\d+|opengl|directx|512\s*mb|1\s*gb|2\s*gb)\b/.test(g)) {
    return 1;
  }

  // Fallback by VRAM mention
  const vramMatch = g.match(/(\d+)\s*gb/i);
  if (vramMatch) {
    const vram = parseInt(vramMatch[1], 10);
    if (vram >= 12) return 4;
    if (vram >= 8) return 3;
    if (vram >= 4) return 2;
    return 1;
  }

  return 2;
}

export type CompatibilityLevel = 'recommended' | 'minimum' | 'below' | 'unknown';

export interface CompatibilityResult {
  level: CompatibilityLevel;
  title: string;
  details: string;
}

function meetsSpec(profile: PcProfile, req: ParsedRequirements | null): boolean | null {
  if (!req) return null;
  const reqRam = parseRamGB(req.ram);
  const reqGpu = estimateRequiredGpuTier(req.gpu);
  if (reqRam === null && reqGpu === null) return null;

  const ramOk = reqRam === null ? true : profile.ramGB >= reqRam;
  const gpuOk = reqGpu === null ? true : profile.gpuTier >= reqGpu;
  return ramOk && gpuOk;
}

export function evaluatePcCompatibility(
  profile: PcProfile,
  minReq: ParsedRequirements | null,
  recReq: ParsedRequirements | null
): CompatibilityResult {
  const meetsRec = meetsSpec(profile, recReq);
  const meetsMin = meetsSpec(profile, minReq);

  if (meetsRec === null && meetsMin === null) {
    return {
      level: 'unknown',
      title: 'Requisitos indisponíveis',
      details: 'A loja não informou especificações estruturadas para comparação.',
    };
  }

  const reqMinRam = parseRamGB(minReq?.ram);
  const reqRecRam = parseRamGB(recReq?.ram);
  const reqMinGpu = estimateRequiredGpuTier(minReq?.gpu);
  const reqRecGpu = estimateRequiredGpuTier(recReq?.gpu);

  if (meetsRec === true || (meetsRec === null && meetsMin === true)) {
    return {
      level: 'recommended',
      title: 'Roda no recomendado',
      details: `Seu perfil (${profile.ramGB} GB RAM) atende às especificações recomendadas deste jogo.`,
    };
  }

  if (meetsMin === true) {
    const gaps: string[] = [];
    if (reqRecRam && profile.ramGB < reqRecRam) gaps.push(`pede ${reqRecRam} GB de RAM no recomendado`);
    if (reqRecGpu && profile.gpuTier < reqRecGpu) gaps.push('GPU recomendada acima do seu perfil');
    return {
      level: 'minimum',
      title: 'Roda no mínimo',
      details:
        gaps.length > 0
          ? `Atende aos requisitos mínimos, mas ${gaps.join(' e ')}.`
          : 'Atende aos requisitos mínimos para jogar com gráficos reduzidos.',
    };
  }

  const blockers: string[] = [];
  if (reqMinRam && profile.ramGB < reqMinRam) blockers.push(`exige no mínimo ${reqMinRam} GB de RAM`);
  if (reqMinGpu && profile.gpuTier < reqMinGpu) blockers.push('placa de vídeo abaixo do mínimo');

  return {
    level: 'below',
    title: 'Abaixo do mínimo',
    details:
      blockers.length > 0
        ? `Seu perfil (${profile.ramGB} GB RAM) está abaixo do exigido: ${blockers.join(' e ')}.`
        : 'As especificações mínimas deste jogo superam o seu perfil atual.',
  };
}
