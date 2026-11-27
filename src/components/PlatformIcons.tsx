import React from 'react';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';

export function MetacriticIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={10.5} fill="#101113" stroke="#FFCC33" strokeWidth={1.8} />
      <SvgText
        x={12}
        y={15.8}
        textAnchor="middle"
        fill="#F4F4F5"
        fontSize={12}
        fontWeight="800"
      >
        m
      </SvgText>
    </Svg>
  );
}

export function SteamIcon({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={10.5} fill="#1B2838" stroke="#66C0F4" strokeWidth={1.4} />
      <Circle cx={15.2} cy={9.2} r={2.6} stroke="#66C0F4" strokeWidth={1.6} />
      <Circle cx={15.2} cy={9.2} r={1.1} fill="#66C0F4" />
      <Circle cx={8.6} cy={14.8} r={2} stroke="#66C0F4" strokeWidth={1.5} />
      <Line x1={10.2} y1={13.6} x2={13.2} y2={11} stroke="#66C0F4" strokeWidth={1.7} strokeLinecap="round" />
      <Line x1={2.5} y1={12.2} x2={7} y2={14.2} stroke="#66C0F4" strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function getMetacriticColor(score: number): string {
  if (score >= 75) return '#66CC33';
  if (score >= 50) return '#FFCC33';
  return '#EF4444';
}
