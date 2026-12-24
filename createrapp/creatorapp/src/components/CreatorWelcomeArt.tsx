import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Compact, dependency-free welcome illustration for creators. */
export function CreatorWelcomeArt({ width = 132, height = 156 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 132 156" fill="none">
      <Defs>
        <LinearGradient id="artBg" x1="8" y1="4" x2="124" y2="152" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#473025" />
          <Stop offset="1" stopColor="#211A16" />
        </LinearGradient>
        <LinearGradient id="artGlow" x1="88" y1="14" x2="117" y2="79" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#F05A28" stopOpacity=".72" />
          <Stop offset="1" stopColor="#F05A28" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="shirt" x1="39" y1="101" x2="91" y2="153" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#F47645" />
          <Stop offset="1" stopColor="#B93F20" />
        </LinearGradient>
      </Defs>
      <Rect width="132" height="156" rx="20" fill="url(#artBg)" />
      <Circle cx="106" cy="34" r="39" fill="url(#artGlow)" />
      <Circle cx="25" cy="34" r="2" fill="#F5A524" />
      <Circle cx="112" cy="96" r="2" fill="#36C79A" />
      <Path d="M0 120c22-13 43-10 62-4 26 9 47 5 70-8v48H0v-36Z" fill="#17130F" fillOpacity=".55" />
      <Rect x="14" y="82" width="25" height="41" rx="3" fill="#74513D" />
      <Rect x="18" y="87" width="17" height="27" rx="1.5" fill="#F2A46C" fillOpacity=".55" />
      <Path d="M17 122h19" stroke="#D9A178" strokeWidth="2" strokeLinecap="round" />
      <Path d="M48 137c2-19 7-31 18-34 10-3 22 4 25 18l4 35H43l5-19Z" fill="url(#shirt)" />
      <Path d="M58 107c1 8 5 13 10 13s10-6 11-14l-3-10H60l-2 11Z" fill="#C98260" />
      <Path d="M53 72c0-15 7-26 20-26 14 0 21 11 20 27l-2 18c-1 13-10 23-20 23S53 102 52 89l1-17Z" fill="#D99571" />
      <Path d="M51 75c-5-18 3-38 23-38 15 0 26 12 23 33-4-6-8-11-10-19-9 9-21 13-36 12v12l-3 0Z" fill="#201713" />
      <Path d="M57 78c2-2 5-2 7 0M78 78c2-2 5-2 7 0" stroke="#38231D" strokeWidth="2" strokeLinecap="round" />
      <Path d="M68 83l-2 8 5 1M64 99c4 3 9 3 13-1" stroke="#9E5145" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M56 69c3-3 7-4 11-3M77 66c4-1 7 0 10 3" stroke="#2B1B17" strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M49 132c-7-3-12-10-14-19l-4 1c0 13 6 23 15 28l3-10Z" fill="#D99571" />
      <Path d="M32 111l-4-7c-.7-1.2-2.4-1.1-2.9.2-.4 1.2 0 2.6.8 3.7l3 4.1 3.1-1Z" fill="#D99571" />
      <Rect x="16" y="92" width="17" height="28" rx="3" transform="rotate(-7 16 92)" fill="#111827" stroke="#F8E8D8" strokeWidth="1.5" />
      <Rect x="19" y="96" width="11" height="18" rx="1.5" transform="rotate(-7 19 96)" fill="#384A5D" />
      <Circle cx="25" cy="116" r="1" fill="#F8E8D8" />
      <Rect x="43" y="129" width="46" height="27" rx="8" fill="#17130F" fillOpacity=".7" />
      <Circle cx="55" cy="142" r="5" fill="#0E9F76" />
      <Path d="m53 142 1.5 1.5 3-3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x="64" y="137" width="18" height="3" rx="1.5" fill="white" fillOpacity=".9" />
      <Rect x="64" y="143" width="13" height="2" rx="1" fill="white" fillOpacity=".45" />
      <Path d="m106 62 2.3 5.7L114 70l-5.7 2.3L106 78l-2.3-5.7L98 70l5.7-2.3L106 62Z" fill="#F5A524" />
    </Svg>
  );
}
