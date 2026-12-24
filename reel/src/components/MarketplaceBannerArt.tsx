import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

type Props = {
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  variant?: 'creator' | 'business' | 'campaign';
};

/** Branded vector artwork used anywhere remote creator imagery is unavailable. */
export function MarketplaceBannerArt({
  width = '100%',
  height = '100%',
  variant = 'creator',
}: Props) {
  const business = variant === 'business';
  const campaign = variant === 'campaign';
  return (
    <Svg width={width} height={height} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="marketBg" x1="21" y1="12" x2="377" y2="290" gradientUnits="userSpaceOnUse">
          <Stop stopColor={business ? '#EFF6FF' : '#FDF0E7'} />
          <Stop offset="1" stopColor={business ? '#C9DDFF' : '#F4C6A8'} />
        </LinearGradient>
        <LinearGradient id="creatorTop" x1="244" y1="149" x2="342" y2="292" gradientUnits="userSpaceOnUse">
          <Stop stopColor="#F47748" />
          <Stop offset="1" stopColor="#B73E22" />
        </LinearGradient>
      </Defs>
      <Rect width="400" height="300" rx="26" fill="url(#marketBg)" />
      <Circle cx="332" cy="46" r="100" fill="#fff" fillOpacity=".24" />
      <Circle cx="48" cy="290" r="120" fill="#fff" fillOpacity=".22" />
      <Path d="M0 213c67-28 122-9 182-17 75-10 126-50 218-24v128H0V213Z" fill="#fff" fillOpacity=".3" />
      {campaign ? (
        <>
          {/* One continuous scene: local shop + creator filming + audience watching. */}
          <Rect x="24" y="93" width="151" height="146" rx="10" fill="#FFFDF9" />
          <Path d="M18 101h163l-13-43H32l-14 43Z" fill="#2563EB" />
          <Path d="M36 59h25v42H23l13-42Zm40 0h25v42H76V59Zm40 0h25v42h-25V59Zm39 0h7l13 42h-20V59Z" fill="#fff" />
          <Rect x="39" y="124" width="46" height="55" rx="4" fill="#DBEAFE" />
          <Rect x="95" y="119" width="59" height="6" rx="3" fill="#2563EB" fillOpacity=".5" />
          <Rect x="95" y="133" width="51" height="5" rx="2.5" fill="#2563EB" fillOpacity=".22" />
          <Rect x="95" y="145" width="54" height="5" rx="2.5" fill="#2563EB" fillOpacity=".22" />
          <Rect x="101" y="191" width="32" height="48" rx="3" fill="#A8C6F6" />
          {/* Shop owner */}
          <Circle cx="61" cy="151" r="13" fill="#CF916B" />
          <Path d="M48 151c1-14 6-21 13-21 9 0 14 8 14 21-4-4-7-8-9-13-4 5-9 8-18 9v4Z" fill="#30211C" />
          <Path d="M43 184c2-14 8-21 18-21s16 8 18 21v18H43v-18Z" fill="#F05A28" />
          {/* Creator, holding a phone to record the shop */}
          <Path d="M173 237c3-39 14-68 37-72 24-4 46 21 52 72v63h-95l6-63Z" fill="url(#creatorTop)" />
          <Path d="M196 160c1 10 5 17 14 17s14-8 15-18l-5-14h-19l-5 15Z" fill="#C88260" />
          <Path d="M184 119c0-23 10-37 27-37 18 0 29 15 27 39l-2 23c-1 18-12 30-25 30-14 0-25-13-26-31l-1-24Z" fill="#D99A75" />
          <Path d="M181 124c-6-27 4-54 31-54 23 0 37 19 31 50-6-7-10-15-13-24-10 11-25 16-45 15v13h-3Z" fill="#2D1C17" />
          <Path d="M191 126c3-2 6-2 9 0m18 0c3-2 6-2 9 0" stroke="#42291F" strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M206 144c4 3 8 3 12 0" stroke="#A95B4C" strokeWidth="2" strokeLinecap="round" />
          <Path d="M184 194c-12-2-19-12-22-25l-6 2c0 17 8 30 21 35l7-12Z" fill="#D99A75" />
          <Path d="M158 171 145 159" stroke="#D99A75" strokeWidth="8" strokeLinecap="round" />
          {/* Phone on a small gimbal pointed at the shop */}
          <Rect x="128" y="129" width="29" height="48" rx="6" transform="rotate(-9 128 129)" fill="#172033" stroke="#fff" strokeWidth="2.5" />
          <Rect x="133" y="135" width="19" height="34" rx="2.5" transform="rotate(-9 133 135)" fill="#9EC5FF" />
          <Circle cx="144" cy="173" r="1.5" fill="#fff" />
          <Path d="m152 188 3 24m-10 0h21" stroke="#172033" strokeWidth="4" strokeLinecap="round" />
          <Circle cx="153" cy="211" r="4" fill="#172033" />
          <Circle cx="166" cy="211" r="4" fill="#172033" />
          {/* Reel feed showing lots of people watching */}
          <Rect x="276" y="58" width="91" height="178" rx="16" fill="#172033" />
          <Rect x="282" y="66" width="79" height="160" rx="10" fill="#fff" />
          <Rect x="289" y="75" width="65" height="53" rx="6" fill="#EAF2FF" />
          <Circle cx="321" cy="94" r="10" fill="#F2B88E" />
          <Path d="M311 94c1-10 5-15 10-15 7 0 11 6 10 15-3-3-5-6-6-9-3 4-7 5-14 6v3Z" fill="#35221C" />
          <Path d="M304 121c1-13 7-20 17-20s16 7 17 20v7h-34v-7Z" fill="#F05A28" />
          <Circle cx="298" cy="143" r="6" fill="#D99A75" />
          <Circle cx="315" cy="143" r="6" fill="#C88260" />
          <Circle cx="332" cy="143" r="6" fill="#E3A67E" />
          <Circle cx="349" cy="143" r="6" fill="#B97655" />
          <Path d="M290 161c1-8 4-11 8-11s7 3 8 11m1 0c1-8 4-11 8-11s7 3 8 11m1 0c1-8 4-11 8-11s7 3 8 11m1 0c1-8 4-11 8-11s7 3 8 11" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
          <Rect x="291" y="174" width="58" height="5" rx="2.5" fill="#172033" fillOpacity=".75" />
          <Rect x="291" y="184" width="44" height="4" rx="2" fill="#172033" fillOpacity=".2" />
          <Path d="M296 207c3-4 8-4 11 0-3 5-8 7-11 9-3-2-8-4-11-9 3-4 8-4 11 0Z" fill="#F05A28" />
          <Rect x="314" y="204" width="35" height="5" rx="2.5" fill="#172033" fillOpacity=".15" />
          {/* Reach and engagement accents */}
          <Circle cx="253" cy="82" r="16" fill="#fff" />
          <Path d="M248 82c0-5 6-6 9-1 3-5 9-4 9 1 0 5-9 11-9 11s-9-6-9-11Z" fill="#F05A28" transform="translate(-4 -4) scale(.9)" />
          <Circle cx="251" cy="119" r="3" fill="#2563EB" />
          <Circle cx="263" cy="109" r="2" fill="#2563EB" fillOpacity=".55" />
          <Path d="M247 190c5-5 11-7 17-6" stroke="#F5A524" strokeWidth="3" strokeLinecap="round" />
          <Path d="m261 178 5 6-7 4" stroke="#F5A524" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <Rect x="291" y="239" width="62" height="20" rx="10" fill="#fff" />
          <Circle cx="303" cy="249" r="4" fill="#0E9F76" />
          <Path d="M301 249h4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
          <Rect x="312" y="246" width="31" height="5" rx="2.5" fill="#172033" fillOpacity=".7" />
        </>
      ) : business ? (
        <>
          <Rect x="48" y="105" width="166" height="146" rx="12" fill="#fff" fillOpacity=".78" />
          <Path d="M36 114h190l-12-36H49l-13 36Z" fill="#2563EB" />
          <Path d="M57 80h28v34H47l10-34Zm43 0h28v34h-28V80Zm43 0h28v34h-28V80Zm41 0h22l12 34h-34V80Z" fill="#fff" fillOpacity=".92" />
          <Rect x="68" y="133" width="51" height="58" rx="4" fill="#DCEBFF" />
          <Rect x="132" y="133" width="60" height="7" rx="3.5" fill="#2563EB" fillOpacity=".45" />
          <Rect x="132" y="148" width="47" height="6" rx="3" fill="#2563EB" fillOpacity=".2" />
          <Rect x="132" y="162" width="55" height="6" rx="3" fill="#2563EB" fillOpacity=".2" />
          <Rect x="127" y="204" width="39" height="47" rx="4" fill="#A8C6F6" />
          <Circle cx="145" cy="149" r="19" fill="#F3BD93" />
          <Path d="M128 148c1-18 8-28 19-28s18 10 19 28c-4-6-9-9-13-17-6 8-14 12-25 13v4Z" fill="#38231D" />
          <Path d="M119 222c3-25 14-39 29-39s26 14 29 39v29h-58v-29Z" fill="#F05A28" />
          <Rect x="264" y="83" width="78" height="153" rx="15" fill="#172033" />
          <Rect x="270" y="91" width="66" height="136" rx="10" fill="#fff" />
          <Circle cx="303" cy="158" r="23" fill="#EAF2FF" />
          <Path d="M292 158h22m-11-11v22" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
          <Rect x="286" y="208" width="34" height="4" rx="2" fill="#B8C9E5" />
        </>
      ) : (
        <>
          <Rect x="43" y="75" width="92" height="133" rx="12" fill="#fff" fillOpacity=".7" />
          <Rect x="53" y="88" width="72" height="82" rx="6" fill="#D8E7FF" />
          <Path d="M62 147c17-27 30-29 52-2v25H62v-23Z" fill="#98B9F4" />
          <Circle cx="92" cy="112" r="15" fill="#F2B88E" />
          <Path d="M77 112c1-15 7-23 16-23 10 0 17 9 16 23-4-4-7-9-9-14-5 6-12 9-23 9v5Z" fill="#35221C" />
          <Rect x="60" y="181" width="57" height="6" rx="3" fill="#2563EB" fillOpacity=".25" />
          <Rect x="60" y="194" width="42" height="5" rx="2.5" fill="#2563EB" fillOpacity=".14" />
          <Path d="M212 254c5-52 22-86 55-90 34-4 65 27 76 90v46H204l8-46Z" fill="url(#creatorTop)" />
          <Path d="M251 167c1 13 6 22 17 22 11 0 17-10 18-23l-6-17h-24l-5 18Z" fill="#C88260" />
          <Path d="M237 113c0-29 13-46 34-46 23 0 37 19 35 49l-3 28c-2 23-16 39-33 39-18 0-31-17-33-39v-31Z" fill="#D99A75" />
          <Path d="M234 120c-8-34 4-68 38-68 29 0 47 24 39 62-7-9-13-19-16-31-13 14-32 20-57 19v18h-4Z" fill="#2D1C17" />
          <Path d="M246 124c4-3 8-3 12 0m24 0c4-3 8-3 12 0" stroke="#42291F" strokeWidth="3" strokeLinecap="round" />
          <Path d="m271 134-2 10 6 1m-10 15c6 4 13 4 19-1" stroke="#A95B4C" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M231 211c-16-3-26-16-30-33l-8 2c0 22 11 39 29 46l9-15Z" fill="#D99A75" />
          <Rect x="177" y="164" width="33" height="58" rx="7" transform="rotate(-8 177 164)" fill="#172033" stroke="#fff" strokeWidth="3" />
          <Rect x="182" y="171" width="23" height="40" rx="3" transform="rotate(-8 182 171)" fill="#9EC5FF" />
          <Circle cx="193" cy="217" r="2" fill="#fff" />
          <Circle cx="344" cy="91" r="24" fill="#fff" fillOpacity=".72" />
          <Path d="m344 75 5 11 12 5-12 5-5 12-5-12-12-5 12-5 5-11Z" fill="#F05A28" />
        </>
      )}
      <Circle cx="356" cy="248" r="5" fill="#F05A28" />
      <Circle cx="31" cy="56" r="4" fill="#2563EB" fillOpacity=".55" />
    </Svg>
  );
}
