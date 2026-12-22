// 《较真》判定接口（完整版，三章 25 关），由 build/engine-full.mjs 生成，请勿手改。
// 前两章：125 条定理；第三章：109 条定理（lean/Ch3.lean）。
(function (root) {
'use strict';
const VERDICTS = {"levels":{"L1":{"mode":"build","worlds":8,"combos":{"all+didnt":{"eq":false,"w":0,"kind":"loose","s":true,"i":false,"thm":"theorem L1_c0_counter : L1.c0 0 ∧ ¬ L1.intent 0 := by decide"},"all+did":{"eq":true,"thm":"theorem L1_c1_equiv : ∀ w, w < 8 → (L1.c1 w ↔ L1.intent w) := by decide"},"some+didnt":{"eq":false,"w":0,"kind":"loose","s":true,"i":false,"thm":"theorem L1_c2_counter : L1.c2 0 ∧ ¬ L1.intent 0 := by decide"},"some+did":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L1_c3_counter : L1.c3 1 ∧ ¬ L1.intent 1 := by decide"}}},"L2":{"mode":"build","worlds":512,"combos":{"kA+dA":{"eq":false,"w":7,"kind":"strict","s":false,"i":true,"thm":"theorem L2_c0_counter : ¬ L2.c0 7 ∧ L2.intent 7 := by decide"},"kA+dE":{"eq":false,"w":73,"kind":"loose","s":true,"i":false,"thm":"theorem L2_c1_counter : L2.c1 73 ∧ ¬ L2.intent 73 := by decide"},"kE+dA":{"eq":true,"thm":"theorem L2_c2_equiv : ∀ w, w < 512 → (L2.c2 w ↔ L2.intent w) := by decide"},"kE+dE":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L2_c3_counter : L2.c3 1 ∧ ¬ L2.intent 1 := by decide"},"dA+kA":{"eq":false,"w":7,"kind":"strict","s":false,"i":true,"thm":"theorem L2_c4_counter : ¬ L2.c4 7 ∧ L2.intent 7 := by decide"},"dA+kE":{"eq":false,"w":273,"kind":"loose","s":true,"i":false,"thm":"theorem L2_c5_counter : L2.c5 273 ∧ ¬ L2.intent 273 := by decide"},"dE+kA":{"eq":false,"w":73,"kind":"loose","s":true,"i":false,"thm":"theorem L2_c6_counter : L2.c6 73 ∧ ¬ L2.intent 73 := by decide"},"dE+kE":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L2_c7_counter : L2.c7 1 ∧ ¬ L2.intent 1 := by decide"}}},"L3":{"mode":"build","worlds":512,"combos":{"some+any":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L3_c0_counter : L3.c0 1 ∧ ¬ L3.intent 1 := by decide"},"some+every":{"eq":false,"w":6,"kind":"loose","s":true,"i":false,"thm":"theorem L3_c1_counter : L3.c1 6 ∧ ¬ L3.intent 6 := by decide"},"some+other":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L3_c2_counter : L3.c2 2 ∧ ¬ L3.intent 2 := by decide"},"all+any":{"eq":false,"w":73,"kind":"loose","s":true,"i":false,"thm":"theorem L3_c3_counter : L3.c3 73 ∧ ¬ L3.intent 73 := by decide"},"all+every":{"eq":false,"w":74,"kind":"strict","s":false,"i":true,"thm":"theorem L3_c4_counter : ¬ L3.c4 74 ∧ L3.intent 74 := by decide"},"all+other":{"eq":true,"thm":"theorem L3_c5_equiv : ∀ w, w < 512 → (L3.c5 w ↔ L3.intent w) := by decide"}}},"L4":{"mode":"build","worlds":64,"combos":{"all+late":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L4_c0_counter : ¬ L4.c0 9 ∧ L4.intent 9 := by decide"},"all+paid":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L4_c1_counter : ¬ L4.c1 9 ∧ L4.intent 9 := by decide"},"all+both":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L4_c2_counter : ¬ L4.c2 9 ∧ L4.intent 9 := by decide"},"lateAll+late":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c3_counter : L4.c3 10 ∧ ¬ L4.intent 10 := by decide"},"lateAll+paid":{"eq":true,"thm":"theorem L4_c4_equiv : ∀ w, w < 64 → (L4.c4 w ↔ L4.intent w) := by decide"},"lateAll+both":{"eq":true,"thm":"theorem L4_c5_equiv : ∀ w, w < 64 → (L4.c5 w ↔ L4.intent w) := by decide"},"lateEx+late":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c6_counter : L4.c6 10 ∧ ¬ L4.intent 10 := by decide"},"lateEx+paid":{"eq":false,"w":11,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c7_counter : L4.c7 11 ∧ ¬ L4.intent 11 := by decide"},"lateEx+both":{"eq":false,"w":11,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c8_counter : L4.c8 11 ∧ ¬ L4.intent 11 := by decide"},"paidAll+late":{"eq":false,"w":11,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c9_counter : L4.c9 11 ∧ ¬ L4.intent 11 := by decide"},"paidAll+paid":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c10_counter : L4.c10 10 ∧ ¬ L4.intent 10 := by decide"},"paidAll+both":{"eq":false,"w":11,"kind":"loose","s":true,"i":false,"thm":"theorem L4_c11_counter : L4.c11 11 ∧ ¬ L4.intent 11 := by decide"}}},"L7":{"mode":"build","worlds":64,"combos":{"all+late":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L7_c0_counter : ¬ L7.c0 9 ∧ L7.intent 9 := by decide"},"all+paid":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L7_c1_counter : ¬ L7.c1 9 ∧ L7.intent 9 := by decide"},"all+both":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L7_c2_counter : ¬ L7.c2 9 ∧ L7.intent 9 := by decide"},"lateAll+late":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c3_counter : L7.c3 10 ∧ ¬ L7.intent 10 := by decide"},"lateAll+paid":{"eq":false,"w":25,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c4_counter : L7.c4 25 ∧ ¬ L7.intent 25 := by decide"},"lateAll+both":{"eq":false,"w":25,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c5_counter : L7.c5 25 ∧ ¬ L7.intent 25 := by decide"},"lateEx+late":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c6_counter : L7.c6 10 ∧ ¬ L7.intent 10 := by decide"},"lateEx+paid":{"eq":false,"w":25,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c7_counter : L7.c7 25 ∧ ¬ L7.intent 25 := by decide"},"lateEx+both":{"eq":false,"w":25,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c8_counter : L7.c8 25 ∧ ¬ L7.intent 25 := by decide"},"paidAll+late":{"eq":true,"thm":"theorem L7_c9_equiv : ∀ w, w < 64 → (L7.c9 w ↔ L7.intent w) := by decide"},"paidAll+paid":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L7_c10_counter : L7.c10 10 ∧ ¬ L7.intent 10 := by decide"},"paidAll+both":{"eq":true,"thm":"theorem L7_c11_equiv : ∀ w, w < 64 → (L7.c11 w ↔ L7.intent w) := by decide"}}},"L8":{"mode":"build","worlds":512,"combos":{"kA+dA":{"eq":false,"w":73,"kind":"strict","s":false,"i":true,"thm":"theorem L8_c0_counter : ¬ L8.c0 73 ∧ L8.intent 73 := by decide"},"kA+dE":{"eq":true,"thm":"theorem L8_c1_equiv : ∀ w, w < 512 → (L8.c1 w ↔ L8.intent w) := by decide"},"kE+dA":{"eq":false,"w":7,"kind":"loose","s":true,"i":false,"thm":"theorem L8_c2_counter : L8.c2 7 ∧ ¬ L8.intent 7 := by decide"},"kE+dE":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L8_c3_counter : L8.c3 1 ∧ ¬ L8.intent 1 := by decide"},"dA+kA":{"eq":false,"w":73,"kind":"strict","s":false,"i":true,"thm":"theorem L8_c4_counter : ¬ L8.c4 73 ∧ L8.intent 73 := by decide"},"dA+kE":{"eq":false,"w":21,"kind":"loose","s":true,"i":false,"thm":"theorem L8_c5_counter : L8.c5 21 ∧ ¬ L8.intent 21 := by decide"},"dE+kA":{"eq":false,"w":74,"kind":"strict","s":false,"i":true,"thm":"theorem L8_c6_counter : ¬ L8.c6 74 ∧ L8.intent 74 := by decide"},"dE+kE":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L8_c7_counter : L8.c7 1 ∧ ¬ L8.intent 1 := by decide"}}},"L9":{"mode":"build","worlds":64,"combos":{"wetD+rained":{"eq":false,"w":25,"kind":"strict","s":false,"i":true,"thm":"theorem L9_c0_counter : ¬ L9.c0 25 ∧ L9.intent 25 := by decide"},"wetD+noRain":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L9_c1_counter : L9.c1 10 ∧ ¬ L9.intent 10 := by decide"},"noRainD+dry":{"eq":false,"w":25,"kind":"strict","s":false,"i":true,"thm":"theorem L9_c2_counter : ¬ L9.c2 25 ∧ L9.intent 25 := by decide"},"dryD+rained":{"eq":false,"w":9,"kind":"strict","s":false,"i":true,"thm":"theorem L9_c3_counter : ¬ L9.c3 9 ∧ L9.intent 9 := by decide"},"dryD+noRain":{"eq":true,"thm":"theorem L9_c4_equiv : ∀ w, w < 64 → (L9.c4 w ↔ L9.intent w) := by decide"},"rainD+dry":{"eq":false,"w":10,"kind":"loose","s":true,"i":false,"thm":"theorem L9_c5_counter : L9.c5 10 ∧ ¬ L9.intent 10 := by decide"}}},"L10":{"mode":"build","worlds":512,"combos":{"gave+back":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L10_c0_counter : L10.c0 2 ∧ ¬ L10.intent 2 := by decide"},"gave+gotW":{"eq":false,"w":98,"kind":"loose","s":true,"i":false,"thm":"theorem L10_c1_counter : L10.c1 98 ∧ ¬ L10.intent 98 := by decide"},"gave+gaveW":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L10_c2_counter : L10.c2 2 ∧ ¬ L10.intent 2 := by decide"},"all+back":{"eq":true,"thm":"theorem L10_c3_equiv : ∀ w, w < 512 → (L10.c3 w ↔ L10.intent w) := by decide"},"all+gotW":{"eq":false,"w":10,"kind":"strict","s":false,"i":true,"thm":"theorem L10_c4_counter : ¬ L10.c4 10 ∧ L10.intent 10 := by decide"},"all+gaveW":{"eq":false,"w":10,"kind":"strict","s":false,"i":true,"thm":"theorem L10_c5_counter : ¬ L10.c5 10 ∧ L10.intent 10 := by decide"},"got+back":{"eq":true,"thm":"theorem L10_c6_equiv : ∀ w, w < 512 → (L10.c6 w ↔ L10.intent w) := by decide"},"got+gotW":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L10_c7_counter : L10.c7 2 ∧ ¬ L10.intent 2 := by decide"},"got+gaveW":{"eq":false,"w":98,"kind":"loose","s":true,"i":false,"thm":"theorem L10_c8_counter : L10.c8 98 ∧ ¬ L10.intent 98 := by decide"}}},"L5":{"mode":"hunt","worlds":512,"intentTbl":"00000001000000110000010100001111000100010011001101010101111111110000001100000011000011110000111100110011001100111111111111111111000001010000111100000101000011110101010111111111010101011111111100001111000011110000111100001111111111111111111111111111111111110001000100110011010101011111111100010001001100110101010111111111001100110011001111111111111111110011001100110011111111111111111101010101111111110101010111111111010101011111111101010101111111111111111111111111111111111111111111111111111111111111111111111111","aiTbl":"00000001000000010000000100000001000000010000000100000001111111110000000100000001000000010000000100000001000000010000000111111111000000010000000100000001000000010000000100000001000000011111111100000001000000010000000100000001000000010000000100000001111111110000000100000001000000010000000100000001000000010000000111111111000000010000000100000001000000010000000100000001000000011111111100000001000000010000000100000001000000010000000100000001111111111111111111111111111111111111111111111111111111111111111111111111","thms":["theorem L5_intent_table : ∀ w, w < 512 → decide (L5.intent w) = L5.intentTable.testBit w := by decide","theorem L5_ai_table : ∀ w, w < 512 → decide (L5.ai w) = L5.aiTable.testBit w := by decide"],"winning":174},"L6":{"mode":"hunt","worlds":64,"intentTbl":"1000000011000000101000001111000010001000110011001010101011111111","aiTbl":"1111111101010101001100110001000100001111000001010000001100000001","thms":["theorem L6_intent_table : ∀ w, w < 64 → decide (L6.intent w) = L6.intentTable.testBit w := by decide","theorem L6_ai_table : ∀ w, w < 64 → decide (L6.ai w) = L6.aiTable.testBit w := by decide"],"winning":38},"L11":{"mode":"build","worlds":8,"combos":{"all+didnt":{"eq":false,"w":1,"kind":"strict","s":false,"i":true,"thm":"theorem L11_c0_counter : ¬ L11.c0 1 ∧ L11.intent 1 := by decide"},"all+did":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L11_c1_counter : ¬ L11.c1 0 ∧ L11.intent 0 := by decide"},"some+didnt":{"eq":true,"thm":"theorem L11_c2_equiv : ∀ w, w < 8 → (L11.c2 w ↔ L11.intent w) := by decide"},"some+did":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L11_c3_counter : ¬ L11.c3 0 ∧ L11.intent 0 := by decide"},"none+didnt":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L11_c4_counter : ¬ L11.c4 0 ∧ L11.intent 0 := by decide"},"none+did":{"eq":false,"w":1,"kind":"strict","s":false,"i":true,"thm":"theorem L11_c5_counter : ¬ L11.c5 1 ∧ L11.intent 1 := by decide"}}},"L12":{"mode":"build","worlds":64,"combos":{"lateEx+paid":{"eq":false,"w":9,"kind":"loose","s":true,"i":false,"thm":"theorem L12_c0_counter : L12.c0 9 ∧ ¬ L12.intent 9 := by decide"},"lateEx+unpaid":{"eq":true,"thm":"theorem L12_c1_equiv : ∀ w, w < 64 → (L12.c1 w ↔ L12.intent w) := by decide"},"lateAll+paid":{"eq":false,"w":9,"kind":"loose","s":true,"i":false,"thm":"theorem L12_c2_counter : L12.c2 9 ∧ ¬ L12.intent 9 := by decide"},"lateAll+unpaid":{"eq":false,"w":11,"kind":"strict","s":false,"i":true,"thm":"theorem L12_c3_counter : ¬ L12.c3 11 ∧ L12.intent 11 := by decide"},"some+paid":{"eq":false,"w":9,"kind":"loose","s":true,"i":false,"thm":"theorem L12_c4_counter : L12.c4 9 ∧ ¬ L12.intent 9 := by decide"},"some+unpaid":{"eq":false,"w":9,"kind":"loose","s":true,"i":false,"thm":"theorem L12_c5_counter : L12.c5 9 ∧ ¬ L12.intent 9 := by decide"},"all+paid":{"eq":false,"w":10,"kind":"strict","s":false,"i":true,"thm":"theorem L12_c6_counter : ¬ L12.c6 10 ∧ L12.intent 10 := by decide"},"all+unpaid":{"eq":false,"w":10,"kind":"strict","s":false,"i":true,"thm":"theorem L12_c7_counter : ¬ L12.c7 10 ∧ L12.intent 10 := by decide"}}},"L13":{"mode":"hunt","worlds":64,"intentTbl":"0000000001111111011111110111111101111111011111110111111101111111","aiTbl":"0000000001010101001100110111011100001111010111110011111101111111","thms":["theorem L13_intent_table : ∀ w, w < 64 → decide (L13.intent w) = L13.intentTable.testBit w := by decide","theorem L13_ai_table : ∀ w, w < 64 → decide (L13.ai w) = L13.aiTable.testBit w := by decide"],"winning":12},"L14":{"mode":"build","worlds":8,"combos":{"only1+did":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L14_c0_counter : L14.c0 1 ∧ ¬ L14.intent 1 := by decide"},"only1+didnt":{"eq":false,"w":7,"kind":"strict","s":false,"i":true,"thm":"theorem L14_c1_counter : ¬ L14.c1 7 ∧ L14.intent 7 := by decide"},"exactly2+did":{"eq":false,"w":7,"kind":"strict","s":false,"i":true,"thm":"theorem L14_c2_counter : ¬ L14.c2 7 ∧ L14.intent 7 := by decide"},"exactly2+didnt":{"eq":false,"w":1,"kind":"loose","s":true,"i":false,"thm":"theorem L14_c3_counter : L14.c3 1 ∧ ¬ L14.intent 1 := by decide"},"atLeast2+did":{"eq":true,"thm":"theorem L14_c4_equiv : ∀ w, w < 8 → (L14.c4 w ↔ L14.intent w) := by decide"},"atLeast2+didnt":{"eq":false,"w":0,"kind":"loose","s":true,"i":false,"thm":"theorem L14_c5_counter : L14.c5 0 ∧ ¬ L14.intent 0 := by decide"},"all+did":{"eq":false,"w":3,"kind":"strict","s":false,"i":true,"thm":"theorem L14_c6_counter : ¬ L14.c6 3 ∧ L14.intent 3 := by decide"},"all+didnt":{"eq":false,"w":0,"kind":"loose","s":true,"i":false,"thm":"theorem L14_c7_counter : L14.c7 0 ∧ ¬ L14.intent 0 := by decide"}}},"L15":{"mode":"hunt","worlds":8,"intentTbl":"00010111","aiTbl":"00010110","thms":["theorem L15_intent_table : ∀ w, w < 8 → decide (L15.intent w) = L15.intentTable.testBit w := by decide","theorem L15_ai_table : ∀ w, w < 8 → decide (L15.ai w) = L15.aiTable.testBit w := by decide"],"winning":1},"L16":{"mode":"hunt","worlds":512,"intentTbl":"00000000000000000000000000000000000000000000000000000000000000000000000001101000011010000000000001101000000000000000000000000000000000000110100001101000000000000110100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001101000011010000000000001101000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000","aiTbl":"00000000000000000000000000000000000000000000000000000000000000000000000001111111011111110111111101111111011111110111111101111111000000000111111101111111011111110111111101111111011111110111111100000000011111110111111101111111011111110111111101111111011111110000000001111111011111110111111101111111011111110111111101111111000000000111111101111111011111110111111101111111011111110111111100000000011111110111111101111111011111110111111101111111011111110000000001111111011111110111111101111111011111110111111101111111","thms":["theorem L16_intent_table : ∀ w, w < 512 → decide (L16.intent w) = L16.intentTable.testBit w := by decide","theorem L16_ai_table : ∀ w, w < 512 → decide (L16.ai w) = L16.aiTable.testBit w := by decide"],"winning":316},"L17":{"mode":"build","worlds":512,"combos":{"kA+dA+cannot":{"eq":false,"w":1,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c0_counter : ¬ L17.c0 1 ∧ L17.intent 1 := by decide"},"kA+dA+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c1_counter : ¬ L17.c1 0 ∧ L17.intent 0 := by decide"},"kA+dE+cannot":{"eq":false,"w":273,"kind":"loose","s":true,"i":false,"thm":"theorem L17_c2_counter : L17.c2 273 ∧ ¬ L17.intent 273 := by decide"},"kA+dE+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c3_counter : ¬ L17.c3 0 ∧ L17.intent 0 := by decide"},"kE+dA+cannot":{"eq":false,"w":7,"kind":"loose","s":true,"i":false,"thm":"theorem L17_c4_counter : L17.c4 7 ∧ ¬ L17.intent 7 := by decide"},"kE+dA+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c5_counter : ¬ L17.c5 0 ∧ L17.intent 0 := by decide"},"kE+dE+cannot":{"eq":false,"w":7,"kind":"loose","s":true,"i":false,"thm":"theorem L17_c6_counter : L17.c6 7 ∧ ¬ L17.intent 7 := by decide"},"kE+dE+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c7_counter : ¬ L17.c7 0 ∧ L17.intent 0 := by decide"},"dA+kA+cannot":{"eq":false,"w":1,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c8_counter : ¬ L17.c8 1 ∧ L17.intent 1 := by decide"},"dA+kA+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c9_counter : ¬ L17.c9 0 ∧ L17.intent 0 := by decide"},"dA+kE+cannot":{"eq":false,"w":273,"kind":"loose","s":true,"i":false,"thm":"theorem L17_c10_counter : L17.c10 273 ∧ ¬ L17.intent 273 := by decide"},"dA+kE+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c11_counter : ¬ L17.c11 0 ∧ L17.intent 0 := by decide"},"dE+kA+cannot":{"eq":true,"thm":"theorem L17_c12_equiv : ∀ w, w < 512 → (L17.c12 w ↔ L17.intent w) := by decide"},"dE+kA+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c13_counter : ¬ L17.c13 0 ∧ L17.intent 0 := by decide"},"dE+kE+cannot":{"eq":false,"w":7,"kind":"loose","s":true,"i":false,"thm":"theorem L17_c14_counter : L17.c14 7 ∧ ¬ L17.intent 7 := by decide"},"dE+kE+can":{"eq":false,"w":0,"kind":"strict","s":false,"i":true,"thm":"theorem L17_c15_counter : ¬ L17.c15 0 ∧ L17.intent 0 := by decide"}}},"L18":{"mode":"hunt","worlds":512,"intentTbl":"00000000000000110000000000000011000000000011001100000000001100110000001100000011000000110000001100110011001100110011001100110011000000000000111100000000000011110000000011111111000000001111111100001111000011110000111100001111111111111111111111111111111111110000000000000011000000000000001100000000001100110000000000110011000000110000001100000011000000110011001100110011001100110011001100000000000011110000000000001111000000001111111100000000111111110000111100001111000011110000111111111111111111111111111111111111","aiTbl":"00000000000000000000000000000000000000000000000000000000000000000000000000111111000000000011111100111111001111110011111100111111000000000011111100000000001111110011111100111111001111110011111100000000001111110000000000111111001111110011111100111111001111110000000000000000000000000000000000000000000000000000000000000000000000000011111100000000001111110011111100111111001111110011111100000000001111110000000000111111001111110011111100111111001111110000000000111111000000000011111100111111001111110011111100111111","thms":["theorem L18_intent_table : ∀ w, w < 512 → decide (L18.intent w) = L18.intentTable.testBit w := by decide","theorem L18_ai_table : ∀ w, w < 512 → decide (L18.ai w) = L18.aiTable.testBit w := by decide"],"winning":144},"L19":{"mode":"build","worlds":512,"combos":{"every+fromSome":{"eq":false,"w":98,"kind":"loose","s":true,"i":false,"thm":"theorem L19_c0_counter : L19.c0 98 ∧ ¬ L19.intent 98 := by decide"},"every+toAll":{"eq":false,"w":36,"kind":"strict","s":false,"i":true,"thm":"theorem L19_c1_counter : ¬ L19.c1 36 ∧ L19.intent 36 := by decide"},"every+toSome":{"eq":false,"w":98,"kind":"loose","s":true,"i":false,"thm":"theorem L19_c2_counter : L19.c2 98 ∧ ¬ L19.intent 98 := by decide"},"every+fromAll":{"eq":false,"w":36,"kind":"strict","s":false,"i":true,"thm":"theorem L19_c3_counter : ¬ L19.c3 36 ∧ L19.intent 36 := by decide"},"one+fromSome":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L19_c4_counter : L19.c4 2 ∧ ¬ L19.intent 2 := by decide"},"one+toAll":{"eq":false,"w":6,"kind":"loose","s":true,"i":false,"thm":"theorem L19_c5_counter : L19.c5 6 ∧ ¬ L19.intent 6 := by decide"},"one+toSome":{"eq":false,"w":2,"kind":"loose","s":true,"i":false,"thm":"theorem L19_c6_counter : L19.c6 2 ∧ ¬ L19.intent 2 := by decide"},"one+fromAll":{"eq":true,"thm":"theorem L19_c7_equiv : ∀ w, w < 512 → (L19.c7 w ↔ L19.intent w) := by decide"}}},"L20":{"mode":"hunt","worlds":64,"intentTbl":"1000000001000000001000000001000000001000000001000000001000000001","aiTbl":"1111111101010101001100110001000100001111000001010000001100000001","thms":["theorem L20_intent_table : ∀ w, w < 64 → decide (L20.intent w) = L20.intentTable.testBit w := by decide","theorem L20_ai_table : ∀ w, w < 64 → decide (L20.ai w) = L20.aiTable.testBit w := by decide"],"winning":19},"L21":{"cards":{"c1":{"status":"true","thm":"Jiaozhen.Ch3.L21.c1_known"},"c2":{"status":"true","thm":"Jiaozhen.Ch3.L21.c2_known"},"c3":{"status":"false","thm":"Jiaozhen.Ch3.L21.c3_false"},"c4":{"status":"true","thm":"Jiaozhen.Ch3.L21.c4_known"},"c5":{"status":"true","thm":"Jiaozhen.Ch3.L21.c5_known"},"c6":{"status":"false","thm":"Jiaozhen.Ch3.L21.c6_false"}},"sets":{"c1":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c1"},"c1,c2":{"proved":true,"thm":"Jiaozhen.Ch3.L21.s_c1_c2"},"c1,c2,c4":{"proved":true,"thm":"Jiaozhen.Ch3.L21.s_c1_c2_c4"},"c1,c2,c5":{"proved":true,"thm":"Jiaozhen.Ch3.L21.s_c1_c2_c5"},"c1,c4":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c1_c4"},"c1,c4,c5":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c1_c4_c5"},"c1,c5":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c1_c5"},"c2":{"proved":false,"world":"w366","thm":"Jiaozhen.Ch3.L21.s_c2"},"c2,c4":{"proved":false,"world":"w366","thm":"Jiaozhen.Ch3.L21.s_c2_c4"},"c2,c4,c5":{"proved":false,"world":"w366","thm":"Jiaozhen.Ch3.L21.s_c2_c4_c5"},"c2,c5":{"proved":false,"world":"w366","thm":"Jiaozhen.Ch3.L21.s_c2_c5"},"c4":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c4"},"c4,c5":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c4_c5"},"c5":{"proved":false,"world":"w372","thm":"Jiaozhen.Ch3.L21.s_c5"}}},"L22":{"cards":{"h1":{"status":"true","thm":"Jiaozhen.Ch3.L22.h1_known"},"h2":{"status":"true","thm":"Jiaozhen.Ch3.L22.h2_known"},"h3":{"status":"true","thm":"Jiaozhen.Ch3.L22.h3_known"},"h4":{"status":"unsure","world":"kRed","thm":"Jiaozhen.Ch3.L22.h4_unsure"},"h5":{"status":"unsure","world":"kGang","thm":"Jiaozhen.Ch3.L22.h5_unsure"},"h6":{"status":"unsure","world":"kHong","thm":"Jiaozhen.Ch3.L22.h6_unsure"}},"sets":{"h1":{"proved":false,"world":"noC","thm":"Jiaozhen.Ch3.L22.s_h1"},"h1,h2":{"proved":false,"world":"noC","thm":"Jiaozhen.Ch3.L22.s_h1_h2"},"h1,h2,h3":{"proved":true,"thm":"Jiaozhen.Ch3.L22.s_h1_h2_h3"},"h1,h3":{"proved":false,"world":"noB","thm":"Jiaozhen.Ch3.L22.s_h1_h3"},"h2":{"proved":false,"world":"noC","thm":"Jiaozhen.Ch3.L22.s_h2"},"h2,h3":{"proved":false,"world":"noA","thm":"Jiaozhen.Ch3.L22.s_h2_h3"},"h3":{"proved":false,"world":"noB","thm":"Jiaozhen.Ch3.L22.s_h3"}}},"L23":{"cards":{"t1":{"status":"true","thm":"Jiaozhen.Ch3.L23.t1_known"},"t2":{"status":"true","thm":"Jiaozhen.Ch3.L23.t2_known"},"t3":{"status":"true","thm":"Jiaozhen.Ch3.L23.t3_known"},"t4":{"status":"false","thm":"Jiaozhen.Ch3.L23.t4_false","world":"kA"},"t5":{"status":"unsure","world":"kB","thm":"Jiaozhen.Ch3.L23.t5_unsure"},"t6":{"status":"unsure","world":"kC","thm":"Jiaozhen.Ch3.L23.t6_unsure"}},"sets":{"t1":{"proved":false,"world":"w4","thm":"Jiaozhen.Ch3.L23.s_t1"},"t1,t2":{"proved":true,"thm":"Jiaozhen.Ch3.L23.s_t1_t2"},"t1,t2,t3":{"proved":true,"thm":"Jiaozhen.Ch3.L23.s_t1_t2_t3"},"t1,t3":{"proved":false,"world":"w4","thm":"Jiaozhen.Ch3.L23.s_t1_t3"},"t2":{"proved":false,"world":"w30","thm":"Jiaozhen.Ch3.L23.s_t2"},"t2,t3":{"proved":false,"world":"w30","thm":"Jiaozhen.Ch3.L23.s_t2_t3"},"t3":{"proved":false,"world":"w4","thm":"Jiaozhen.Ch3.L23.s_t3"}}},"L24":{"cards":{"k1":{"status":"true","thm":"Jiaozhen.Ch3.L24.k1_known"},"k2":{"status":"true","thm":"Jiaozhen.Ch3.L24.k2_known"},"k3":{"status":"true","thm":"Jiaozhen.Ch3.L24.k3_known"},"k4":{"status":"false","thm":"Jiaozhen.Ch3.L24.k4_false","world":"kDiag"},"k5":{"status":"unsure","world":"kShift","thm":"Jiaozhen.Ch3.L24.k5_unsure"},"k6":{"status":"unsure","world":"kNoC","thm":"Jiaozhen.Ch3.L24.k6_unsure"}},"sets":{"k1":{"proved":false,"world":"kd4","thm":"Jiaozhen.Ch3.L24.s_k1"},"k1,k2":{"proved":false,"world":"kd4","thm":"Jiaozhen.Ch3.L24.s_k1_k2"},"k1,k2,k3":{"proved":true,"thm":"Jiaozhen.Ch3.L24.s_k1_k2_k3"},"k1,k3":{"proved":false,"world":"kd3","thm":"Jiaozhen.Ch3.L24.s_k1_k3"},"k2":{"proved":false,"world":"kd4","thm":"Jiaozhen.Ch3.L24.s_k2"},"k2,k3":{"proved":false,"world":"kdA","thm":"Jiaozhen.Ch3.L24.s_k2_k3"},"k3":{"proved":false,"world":"kd3","thm":"Jiaozhen.Ch3.L24.s_k3"}}},"L25":{"cards":{"s1":{"status":"true","thm":"Jiaozhen.Ch3.L25.s1_known"},"s2":{"status":"true","thm":"Jiaozhen.Ch3.L25.s2_known"},"s3":{"status":"true","thm":"Jiaozhen.Ch3.L25.s3_known"},"s4":{"status":"true","thm":"Jiaozhen.Ch3.L25.s4_known"},"s5":{"status":"unsure","world":"kPair","thm":"Jiaozhen.Ch3.L25.s5_unsure"},"s6":{"status":"unsure","world":"kPath","thm":"Jiaozhen.Ch3.L25.s6_unsure"}},"sets":{"s1":{"proved":false,"world":"miss","thm":"Jiaozhen.Ch3.L25.s_s1"},"s1,s2":{"proved":true,"thm":"Jiaozhen.Ch3.L25.s_s1_s2"},"s1,s2,s3":{"proved":true,"thm":"Jiaozhen.Ch3.L25.s_s1_s2_s3"},"s1,s2,s4":{"proved":true,"thm":"Jiaozhen.Ch3.L25.s_s1_s2_s4"},"s1,s3":{"proved":false,"world":"miss","thm":"Jiaozhen.Ch3.L25.s_s1_s3"},"s1,s3,s4":{"proved":false,"world":"miss","thm":"Jiaozhen.Ch3.L25.s_s1_s3_s4"},"s1,s4":{"proved":false,"world":"miss","thm":"Jiaozhen.Ch3.L25.s_s1_s4"},"s2":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s2"},"s2,s3":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s2_s3"},"s2,s3,s4":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s2_s3_s4"},"s2,s4":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s2_s4"},"s3":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s3"},"s3,s4":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s3_s4"},"s4":{"proved":false,"world":"tri","thm":"Jiaozhen.Ch3.L25.s_s4"}}}},"lean":"Lean (version 4.35.0, Release)","generatedAt":"2026-12-22T05:50:22.427Z","theorems":125,"sentences":111,"axioms":["propext","Quot.sound"],"comparisons":75120,"checkMs":19550,"ch3":{"lean":"Lean (version 4.35.0, Release)","theorems":109,"axioms":["Classical.choice","Quot.sound","propext"],"generatedAt":"2026-12-14T13:17:16.229Z"}};
// 《较真》试玩原型第 2 版：关卡定义和逻辑。
// 网页和生成 Lean 文件的脚本共用这一份。改关卡只改这里，然后重新运行 build/gen.mjs 和 build/build.mjs。
//
// 每关的积木都用大白话写；每块积木背后对应一段逻辑（语法树），由 build() 拼成完整的命题交给 Lean。
// 每关的 reason / intentReason / aiReason 用大白话解释“这句话在这种情况下对不对、为什么”，
// 构建时会逐个情况核对：它们判断的对错必须和 Lean 算出来的完全一致。
//
// blocks 里的先后就是积木区里的先后：同一组排在一起，组的先后看这一组第一块排在哪。
// 对的那块别总放在每组第一个，玩家会看出规律（2026-12-22 打乱过一次，现在分散在第 1 到第 4 个）。
// 第 1 关第一组的“每个人都”留在最前面：新手指引的手示范拖的是第一格能放的第一块积木。

const PEOPLE = ['小明', '小红', '小刚'];
const KEYS = ['A', 'B', 'C'];
const DOORS = ['1', '2', '3'];
const DAYS = ['周一', '周二', '周三'];
const R3 = [0, 1, 2];
// 积木区里每种积木的名字（界面上可以用来分颜色、写小标题）
const GROUP_NAMES = { who: '说谁', what: '说怎么样', key: '说钥匙', door: '说门', whom: '说给谁', day: '说哪些日子', verb: '说开不开' };
const keyName = (k) => `钥匙 ${KEYS[k]}`;
const doorName = (d) => `${DOORS[d]} 号门`;

// ---------- 命题的语法树 ----------
const all = (v, dom, b) => ({ t: 'all', v, dom, b });
const ex = (v, dom, b) => ({ t: 'ex', v, dom, b });
const and = (a, b) => ({ t: 'and', a, b });
const imp = (a, b) => ({ t: 'imp', a, b });
const not = (a) => ({ t: 'not', a });
const neq = (a, b) => ({ t: 'neq', a, b });
const atom = (p, ...args) => ({ t: 'atom', p, args });

// 一种“情况”用一个整数编码：每个事实占一位。一元谓词占 base+i 位，二元谓词占 base+3i+j 位。
function bitOf(atoms, p, args) {
  const a = atoms[p];
  return a.base + (a.arity === 1 ? args[0] : args[0] * 3 + args[1]);
}
function has(w, atoms, p, ...args) {
  return ((w >> bitOf(atoms, p, args)) & 1) === 1;
}
function evalF(f, w, atoms, env = {}) {
  switch (f.t) {
    case 'all': return R3.every((i) => evalF(f.b, w, atoms, { ...env, [f.v]: i }));
    case 'ex': return R3.some((i) => evalF(f.b, w, atoms, { ...env, [f.v]: i }));
    case 'and': return evalF(f.a, w, atoms, env) && evalF(f.b, w, atoms, env);
    case 'imp': return !evalF(f.a, w, atoms, env) || evalF(f.b, w, atoms, env);
    case 'not': return !evalF(f.a, w, atoms, env);
    case 'neq': return env[f.a] !== env[f.b];
    case 'atom': return has(w, atoms, f.p, ...f.args.map((v) => env[v]));
    default: throw new Error('未知节点 ' + f.t);
  }
}
function leanCompiled(f) {
  switch (f.t) {
    case 'all': return `∀ ${f.v} : Fin 3, ${leanCompiled(f.b)}`;
    case 'ex': return `∃ ${f.v} : Fin 3, ${leanCompiled(f.b)}`;
    case 'and': return `(${leanCompiled(f.a)}) ∧ (${leanCompiled(f.b)})`;
    case 'imp': return `(${leanCompiled(f.a)}) → (${leanCompiled(f.b)})`;
    case 'not': return `¬ (${leanCompiled(f.a)})`;
    case 'neq': return `${f.a} ≠ ${f.b}`;
    case 'atom': return `${f.p} w ${f.args.join(' ')} = true`;
    default: throw new Error('未知节点 ' + f.t);
  }
}
const PREC = { all: 0, ex: 0, imp: 1, and: 2, not: 3, neq: 4, atom: 4 };
function leanPretty(f, ctx = 0) {
  let s;
  switch (f.t) {
    case 'all': s = `∀ ${f.v}, ${leanPretty(f.b, 0)}`; break;
    case 'ex': s = `∃ ${f.v}, ${leanPretty(f.b, 0)}`; break;
    case 'imp': s = `${leanPretty(f.a, 2)} → ${leanPretty(f.b, 1)}`; break;
    case 'and': s = `${leanPretty(f.a, 3)} ∧ ${leanPretty(f.b, 2)}`; break;
    case 'not': s = `¬${leanPretty(f.a, 4)}`; break;
    case 'neq': s = `${f.a} ≠ ${f.b}`; break;
    case 'atom': s = `${f.p} ${f.args.join(' ')}`; break;
    default: throw new Error('未知节点 ' + f.t);
  }
  return PREC[f.t] < ctx ? `(${s})` : s;
}

// ---------- 文字工具 ----------
// 中文之间不留空格，字母数字和中文之间留一个空格，全角标点两边不留空格。
function tidy(s) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/ ?([，。、：；！？「」（）]) ?/g, '$1')
    .replace(/([^\x00-\x7F]) (?=[^\x00-\x7F])/g, '$1')
    .replace(/([A-Za-z0-9])(?=[一-鿿])/g, '$1 ')
    .replace(/([一-鿿])(?=[A-Za-z0-9])/g, '$1 ')
    .trim();
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}
function joinAnd(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join('、') + '和' + items[items.length - 1];
}
// 第三项可选：告诉界面这条原因具体说的是哪几格（cells）或哪几支送礼箭头（arrows），
// 每一项都带上原因声称的状态（open / gave），test/highlight-check.mjs 会逐个情况核对。
const say = (val, text, mark) => (mark ? [val, tidy(text), mark] : [val, tidy(text)]);

// ---------- 积木的摆放 ----------
function choiceOf(L, ids) {
  const c = {};
  L.slots.forEach((s, i) => { c[s.id] = ids[i] == null ? null : L.blocks.find((b) => b.id === ids[i]); });
  return c;
}
const keyOf = (ids) => ids.join('+');
const isFull = (ids) => ids.every((x) => x != null);
function isValid(L, ids) {
  return isFull(ids) && (!L.valid || L.valid(choiceOf(L, ids)));
}
// 所有合法的摆法：每个空放一块能放进去的积木，同一块不能用两次。
function placementsOf(L) {
  const res = [];
  const rec = (i, cur) => {
    if (i === L.slots.length) { if (isValid(L, cur)) res.push([...cur]); return; }
    for (const b of L.blocks) {
      if (cur.includes(b.id) || !L.slots[i].accepts.includes(b.group)) continue;
      cur.push(b.id); rec(i + 1, cur); cur.pop();
    }
  };
  rec(0, []);
  return res;
}
// 把句子读出来（空着的格子用“＿＿”）
function sentenceText(L, c) {
  return tidy(L.segments(c).map((p) => (typeof p === 'string' ? p : c[p.slot] ? c[p.slot].text : '＿＿')).join(' '));
}

// ---------- 关卡 ----------
const TA = { Trash: { arity: 1, base: 0 } };
const KA = { Opens: { arity: 2, base: 0 } };
const GA = { Gift: { arity: 2, base: 0 } };
const LA = { Late: { arity: 1, base: 0 }, Paid: { arity: 1, base: 3 } };
const RA = { Rain: { arity: 1, base: 0 }, Wet: { arity: 1, base: 3 } };
const P = (i) => PEOPLE[i];
const Q = (q, v, dom, b) => (q === 'all' ? all(v, dom, b) : ex(v, dom, b));

// 钥匙和门：第 2 关和第 5 关共用
const opens = (w) => (k, d) => has(w, KA, 'Opens', k, d);
function describeKeys(w) {
  const O = opens(w);
  const parts = R3.map((k) => {
    const ds = R3.filter((d) => O(k, d));
    return ds.length ? `${keyName(k)} 能开${ds.map((d) => DOORS[d]).join('、')} 号门` : `${keyName(k)} 哪扇门都开不了`;
  });
  return R3.every((k) => !R3.some((d) => O(k, d))) ? '三把钥匙哪扇门都开不了。' : tidy(parts.join('；') + '。');
}
// 原因里点到的格子：key、door 是下标，open 是原因声称的状态（能开 / 打不开）
const cell = (key, door, open) => ({ key, door, open });
const keyMarks = (list) => ({ cells: list });
function reasonKeys(order, kq, dq, w) {
  // order 'kd'：先说钥匙再说门；'dk'：先说门再说钥匙
  const O = opens(w);
  const on = (k, d) => cell(k, d, true);
  const off = (k, d) => cell(k, d, false);
  const all9 = () => R3.flatMap((k) => R3.map((d) => on(k, d)));
  if (order === 'kd') {
    const inner = (k) => (dq === 'all' ? R3.every((d) => O(k, d)) : R3.some((d) => O(k, d)));
    if (kq === 'ex') {
      const k = R3.find(inner);
      if (k !== undefined) {
        if (dq === 'all') return say(true, `${keyName(k)} 能打开全部三扇门。`, keyMarks(R3.map((d) => on(k, d))));
        const d = R3.find((x) => O(k, x));
        return say(true, `${keyName(k)} 能打开 ${doorName(d)}，有一扇就够了。`, keyMarks([on(k, d)]));
      }
      // 每把钥匙各标出一扇它打不开的门
      if (dq === 'all') return say(false, '没有哪一把钥匙能打开全部三扇门。', keyMarks(R3.map((kk) => off(kk, R3.find((d) => !O(kk, d))))));
      return say(false, '三把钥匙哪扇门都打不开。', keyMarks(R3.flatMap((kk) => R3.map((d) => off(kk, d)))));
    }
    const k = R3.find((x) => !inner(x));
    if (k === undefined) {
      if (dq === 'all') return say(true, '每把钥匙都能打开全部三扇门。', keyMarks(all9()));
      return say(true, '每把钥匙都至少能打开一扇门。', keyMarks(R3.map((kk) => on(kk, R3.find((d) => O(kk, d))))));
    }
    if (dq === 'all') {
      const d = R3.find((x) => !O(k, x));
      return say(false, `${keyName(k)} 打不开 ${doorName(d)}。`, keyMarks([off(k, d)]));
    }
    return say(false, `${keyName(k)} 一扇门都打不开。`, keyMarks(R3.map((d) => off(k, d))));
  }
  const inner = (d) => (kq === 'all' ? R3.every((k) => O(k, d)) : R3.some((k) => O(k, d)));
  if (dq === 'ex') {
    const d = R3.find(inner);
    if (d !== undefined) {
      if (kq === 'all') return say(true, `${doorName(d)}三把钥匙都能打开。`, keyMarks(R3.map((k) => on(k, d))));
      const k = R3.find((x) => O(x, d));
      return say(true, `${doorName(d)}能用${keyName(k)} 打开，有一扇就够了。`, keyMarks([on(k, d)]));
    }
    // 每扇门各标出一把打不开它的钥匙
    if (kq === 'all') return say(false, '没有哪扇门是三把钥匙都能打开的。', keyMarks(R3.map((dd) => off(R3.find((k) => !O(k, dd)), dd))));
    return say(false, '三扇门哪把钥匙都打不开。', keyMarks(R3.flatMap((k) => R3.map((dd) => off(k, dd)))));
  }
  const d = R3.find((x) => !inner(x));
  if (d === undefined) {
    if (kq === 'all') return say(true, '每扇门，三把钥匙都能打开。', keyMarks(all9()));
    const pick = R3.map((dd) => on(R3.find((k) => O(k, dd)), dd));
    return say(true, `每扇门都有钥匙能开：${pick.map((p) => `${doorName(p.door)}用${keyName(p.key)}`).join('，')}。`, keyMarks(pick));
  }
  if (kq === 'all') {
    const k = R3.find((x) => !O(x, d));
    return say(false, `${doorName(d)}，${keyName(k)} 打不开。`, keyMarks([off(k, d)]));
  }
  return say(false, `${doorName(d)}没有钥匙能打开。`, keyMarks(R3.map((k) => off(k, d))));
}

// 钥匙和门的“说准它”关（第 2 关、第 8 关）：积木、拼法、原因都一样，只有原话不同。
const KEY_PUZZLE = {
  blocks: [
    { id: 'kA', group: 'key', text: '每一把钥匙', q: 'all' },
    { id: 'kE', group: 'key', text: '有一把钥匙', q: 'ex' },
    { id: 'dA', group: 'door', text: '每一扇门', q: 'all' },
    { id: 'dE', group: 'door', text: '有一扇门', q: 'ex' },
  ],
  slots: [{ id: 'a', accepts: ['key', 'door'], hint: '先说' }, { id: 'b', accepts: ['key', 'door'], hint: '再说' }],
  valid: (c) => c.a.group !== c.b.group,
  invalidMsg: '要一块说钥匙、一块说门，才能拼成一句话。',
  segments(c) {
    const a = c.a;
    const b = c.b;
    const mid = a && b && a.q === 'all' && b.q === 'ex' && a.group !== b.group ? '，都' : '，';
    let end = '能打开';
    if (a && b && a.group !== b.group) {
      if (a.group === 'key') end = b.q === 'all' ? '它都能打开' : '它能打开';
      else end = b.q === 'all' ? '都能打开它' : '能打开它';
    }
    return [{ slot: 'a' }, mid, { slot: 'b' }, end, '。'];
  },
  build(c) {
    const body = atom('Opens', 'k', 'd');
    return c.a.group === 'key'
      ? Q(c.a.q, 'k', 'key', Q(c.b.q, 'd', 'door', body))
      : Q(c.a.q, 'd', 'door', Q(c.b.q, 'k', 'key', body));
  },
  reason(c, w) {
    const keyFirst = c.a.group === 'key';
    const kb = keyFirst ? c.a : c.b;
    const db = keyFirst ? c.b : c.a;
    return reasonKeys(keyFirst ? 'kd' : 'dk', kb.q, db.q, w);
  },
  describe: describeKeys,
};

// 送礼物：原因里点到的箭头，from 送给 to；gave 是原因声称的状态（送过 / 没送过）
const arrow = (from, to, gave) => ({ from, to, gave });
const giftMarks = (list) => ({ arrows: list });

function describeGifts(w) {
  const G = (x, y) => has(w, GA, 'Gift', x, y);
  if (!R3.some((x) => R3.some((y) => G(x, y)))) return '谁都没送过礼物。';
  return R3.map((x) => {
    const to = R3.filter((y) => G(x, y));
    return to.length ? `${P(x)}送给了${joinAnd(to.map((y) => (y === x ? '自己' : P(y))))}` : `${P(x)}没送过礼物`;
  }).join('；') + '。';
}

// 迟到和罚款
const lateOf = (w) => (x) => has(w, LA, 'Late', x);
const paidOf = (w) => (x) => has(w, LA, 'Paid', x);

// 迟到和罚款的“说准它”关（第 4 关、第 7 关）：积木、拼法、原因都一样，只有原话不同。
const LATE_PUZZLE = {
  blocks: [
    { id: 'all', group: 'who', text: '每个人', q: 'all', only: null },
    { id: 'lateAll', group: 'who', text: '每个迟到的人', q: 'all', only: 'late' },
    { id: 'lateEx', group: 'who', text: '有个迟到的人', q: 'ex', only: 'late' },
    { id: 'paidAll', group: 'who', text: '每个交了罚款的人', q: 'all', only: 'paid' },
    { id: 'late', group: 'what', text: '迟到了' },
    { id: 'paid', group: 'what', text: '交了罚款' },
    { id: 'both', group: 'what', text: '迟到了，也交了罚款' },
  ],
  slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
  segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
  build(c) {
    const pred = c.what.id === 'paid' ? atom('Paid', 'x') : c.what.id === 'late' ? atom('Late', 'x') : and(atom('Late', 'x'), atom('Paid', 'x'));
    if (c.who.id === 'lateEx') return ex('x', 'person', and(atom('Late', 'x'), pred));
    if (c.who.only === 'late') return all('x', 'person', imp(atom('Late', 'x'), pred));
    if (c.who.only === 'paid') return all('x', 'person', imp(atom('Paid', 'x'), pred));
    return all('x', 'person', pred);
  },
  reason(c, w) {
    const L = lateOf(w);
    const Pd = paidOf(w);
    const pred = { paid: Pd, late: L, both: (x) => L(x) && Pd(x) }[c.what.id];
    const why = (x) => (c.what.id === 'paid' ? '没交罚款' : c.what.id === 'late' ? '没迟到' : !L(x) ? '没迟到' : '没交罚款');
    if (c.who.id === 'lateEx') {
      const late = R3.filter(L);
      const x = late.find(pred);
      if (x !== undefined) return say(true, c.what.id === 'late' ? `${P(x)}迟到了，有一个人就够了。` : `${P(x)}迟到了，也交了罚款，有一个人就够了。`);
      if (!late.length) return say(false, '这里没有人迟到。');
      return say(false, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}没交罚款。`);
    }
    if ((c.who.only === 'late' && c.what.id === 'late') || (c.who.only === 'paid' && c.what.id === 'paid')) {
      return say(true, `这句话说了等于没说：${c.what.id === 'late' ? '迟到的人当然迟到了' : '交了罚款的人当然交了罚款'}，怎么摆都成立。`);
    }
    const R = c.who.only === 'late' ? L : c.who.only === 'paid' ? Pd : () => true;
    const word = c.who.only === 'late' ? '迟到了' : c.who.only === 'paid' ? '交了罚款' : '';
    const S = R3.filter(R);
    const x = S.find((i) => !pred(i));
    if (x !== undefined) return say(false, word ? `${P(x)}${word}，却${why(x)}。` : `${P(x)}${why(x)}。`);
    const pw = { paid: '交了罚款', late: '迟到了', both: '迟到了，也交了罚款' }[c.what.id];
    if (!word) return say(true, `三个人都${pw}。`);
    if (!S.length) return say(true, `这里没有人${word}，所以这句话挑不出毛病。`);
    const adj = c.who.only === 'late' ? '迟到' : '交了罚款';
    const rest = c.what.id === 'both' ? (c.who.only === 'late' ? '交了罚款' : '迟到了') : pw;
    return say(true, `${adj}的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${rest}。`);
  },
  describe(w) {
    const L = lateOf(w);
    const Pd = paidOf(w);
    return R3.map((x) => `${P(x)}${L(x) ? '迟到了' : '准时到'}，${Pd(x) ? '交了罚款' : '没交罚款'}`).join('；') + '。';
  },
  // 尽量用“有人迟到、也有人交了罚款”的情况当反例，免得争论“没人迟到时原话算不算成立”
  penalty: (w) => (R3.some(lateOf(w)) ? 0 : 100) + (R3.some(paidOf(w)) ? 0 : 50),
};

// 下雨和地湿
const rainOf = (w) => (t) => has(w, RA, 'Rain', t);
const wetOf = (w) => (t) => has(w, RA, 'Wet', t);

// “{哪些日子}，{怎么样}”这种说下雨和地湿的句子（第 9 关）：t1、c1 说的是哪些日子，t2、v2 说那些日子怎么样。
// topic 是 'rain'（下没下雨）或 'ground'（地上湿不湿）。
const rainPhrase = (topic, v) => (topic === 'rain' ? (v ? '下了雨' : '没下雨') : v ? '地上是湿的' : '地上是干的');
const rainAdj = (topic, v) => (topic === 'rain' ? (v ? '下雨' : '没下雨') : v ? '地上湿' : '地上干');
const rainNone = (topic, v) => (topic === 'rain' ? (v ? '都没下雨' : '都下了雨') : v ? '地上都是干的' : '地上都是湿的');
const rainSay = (topic, v, many) => (topic === 'rain' ? `${many ? '都' : ''}${v ? '下了雨' : '没下雨'}` : `地上${many ? '都' : ''}${v ? '是湿的' : '是干的'}`);
function reasonRainRule(t1, c1, t2, v2, w, who = '这句话') {
  const val = { rain: rainOf(w), ground: wetOf(w) };
  const S = R3.filter((t) => val[t1](t) === c1);
  const bad = S.find((t) => val[t2](t) !== v2);
  if (bad !== undefined) return say(false, `${DAYS[bad]}${rainPhrase(t1, c1)}，可那天${rainPhrase(t2, !v2)}。`);
  if (!S.length) return say(true, `这三天${rainNone(t1, c1)}，${who}挑不出毛病。`);
  return say(true, `${rainAdj(t1, c1)}的${joinAnd(S.map((t) => DAYS[t]))}，${rainSay(t2, v2, S.length > 1)}。`);
}
function describeRain(w) {
  const R = rainOf(w);
  const W = wetOf(w);
  return R3.map((t) => `${DAYS[t]}${R(t) ? '下雨' : '没下雨'}，地上${W(t) ? '湿' : '干'}`).join('；') + '。';
}

// 有来有往（第 10 关）：送礼物的几个小工具。给自己买的不算送礼，也不算收到礼物。
function giftsOf(w) {
  const G = (x, y) => has(w, GA, 'Gift', x, y);
  const others = (x) => R3.filter((y) => y !== x);
  const from = (y) => others(y).filter((x) => G(x, y)); // 谁送过 y 礼物
  const to = (y) => others(y).filter((z) => G(y, z)); // y 送过谁礼物
  const owe = (y) => from(y).filter((x) => !G(y, x)); // 送过 y 礼物、y 却没给他回礼的人
  // 互相送过礼物的两个人，每对只算一次；只看 list 里这些人收到的礼物
  const pairs = (list = R3) => {
    const out = [];
    for (const y of list) for (const x of from(y)) if (G(y, x)) { const pr = x < y ? [x, y] : [y, x]; if (!out.some((q) => q[0] === pr[0] && q[1] === pr[1])) out.push(pr); }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  return { G, others, from, to, owe, pairs };
}
const pairText = (ps) => `${ps.map(([a, b]) => `${P(a)}和${P(b)}`).join('、')}${ps.length > 1 ? '都' : ''}互相送过礼物`;
const pairMarks = (ps) => ps.flatMap(([a, b]) => [arrow(a, b, true), arrow(b, a, true)]);

// ---------- 第二章（第 11–20 关，2026-12-14 加）用到的小工具 ----------
const trashOf = (w) => (i) => has(w, TA, 'Trash', i);

// 数人数：lit(v) 是“v 倒过垃圾”或“v 没倒过垃圾”这样的一句话
const atLeast2 = (lit) => ex('x', 'person', ex('y', 'person', and(neq('x', 'y'), and(lit('x'), lit('y')))));
const exactly2 = (lit) => ex('x', 'person', ex('y', 'person', and(neq('x', 'y'), and(lit('x'), and(lit('y'), all('z', 'person', imp(neq('z', 'x'), imp(neq('z', 'y'), not(lit('z'))))))))));
const exactly1 = (lit) => ex('x', 'person', and(lit('x'), all('y', 'person', imp(neq('y', 'x'), not(lit('y'))))));
const atMost1 = (lit) => all('x', 'person', all('y', 'person', imp(neq('x', 'y'), imp(lit('x'), not(lit('y'))))));
const trashLit = (yes) => (v) => (yes ? atom('Trash', v) : not(atom('Trash', v)));
const NUM = ['零', '一', '两', '三'];

// 把三个人倒没倒过垃圾说全：S 是“倒过”（yes）或“没倒过”（!yes）的人
function trashCount(w, yes) {
  const T = trashOf(w);
  const S = R3.filter((i) => (yes ? T(i) : !T(i)));
  const rest = R3.filter((i) => !S.includes(i));
  const pos = yes ? '倒过垃圾' : '没倒过垃圾';
  const neg = yes ? '没倒过垃圾' : '倒过垃圾';
  let text;
  if (!rest.length) text = `三个人都${pos}`;
  else if (!S.length) text = `三个人都${neg}`;
  else text = `${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${pos}，${joinAnd(rest.map(P))}${rest.length > 1 ? '都' : ''}${yes ? '没倒过' : '倒过'}`;
  return { n: S.length, text };
}
// “{几个人}{倒过 / 没倒过垃圾}”这种数人数的句子
function reasonCount(kind, yes, w) {
  const { n, text } = trashCount(w, yes);
  const who = yes ? '倒过的' : '没倒过的';
  const few = n ? `${who}只有一个人` : `${who}一个都没有`;
  switch (kind) {
    case 'atLeast2': return say(n >= 2, `${text}，${n === 3 ? '够两个了' : n === 2 ? '已经有两个人了' : few}。`);
    case 'exactly2': return say(n === 2, `${text}，${n === 2 ? '正好两个人' : n === 3 ? '是三个人，不是正好两个' : few}。`);
    case 'only1': return say(n === 1, `${text}，${n === 1 ? '正好一个人' : n ? `${who}有${NUM[n]}个人` : few}。`);
    case 'all': return say(n === 3, `${text}。`);
    default: throw new Error('不认识的说法 ' + kind);
  }
}

// 钥匙和门，说“打不开”的版本（第 17 关）：和 reasonKeys 一样，只是把“能打开”换成“打不开”
function reasonKeysNeg(order, kq, dq, w) {
  const O = opens(w);
  const N = (k, d) => !O(k, d);
  const on = (k, d) => cell(k, d, true);
  const off = (k, d) => cell(k, d, false);
  const all9 = (open) => R3.flatMap((k) => R3.map((d) => cell(k, d, open)));
  if (order === 'kd') {
    const inner = (k) => (dq === 'all' ? R3.every((d) => N(k, d)) : R3.some((d) => N(k, d)));
    if (kq === 'ex') {
      const k = R3.find(inner);
      if (k !== undefined) {
        if (dq === 'all') return say(true, `${keyName(k)} 三扇门都打不开。`, keyMarks(R3.map((d) => off(k, d))));
        const d = R3.find((x) => N(k, x));
        return say(true, `${keyName(k)} 打不开 ${doorName(d)}，有一扇就够了。`, keyMarks([off(k, d)]));
      }
      // 每把钥匙各标出一扇它能打开的门
      if (dq === 'all') return say(false, '没有哪把钥匙是三扇门都打不开的。', keyMarks(R3.map((kk) => on(kk, R3.find((d) => O(kk, d))))));
      return say(false, '三把钥匙三扇门都能打开。', keyMarks(all9(true)));
    }
    const k = R3.find((x) => !inner(x));
    if (k === undefined) {
      if (dq === 'all') return say(true, '三把钥匙哪扇门都打不开。', keyMarks(all9(false)));
      return say(true, '每把钥匙都至少有一扇门打不开。', keyMarks(R3.map((kk) => off(kk, R3.find((d) => N(kk, d))))));
    }
    if (dq === 'all') {
      const d = R3.find((x) => O(k, x));
      return say(false, `${keyName(k)} 能打开 ${doorName(d)}。`, keyMarks([on(k, d)]));
    }
    return say(false, `${keyName(k)} 三扇门都能打开。`, keyMarks(R3.map((d) => on(k, d))));
  }
  const inner = (d) => (kq === 'all' ? R3.every((k) => N(k, d)) : R3.some((k) => N(k, d)));
  if (dq === 'ex') {
    const d = R3.find(inner);
    if (d !== undefined) {
      if (kq === 'all') return say(true, `${doorName(d)}三把钥匙都打不开。`, keyMarks(R3.map((k) => off(k, d))));
      const k = R3.find((x) => N(x, d));
      return say(true, `${doorName(d)}，${keyName(k)} 打不开，有一扇就够了。`, keyMarks([off(k, d)]));
    }
    // 每扇门各标出一把能打开它的钥匙
    if (kq === 'all') return say(false, '没有哪扇门是三把钥匙都打不开的。', keyMarks(R3.map((dd) => on(R3.find((k) => O(k, dd)), dd))));
    return say(false, '三扇门三把钥匙都能打开。', keyMarks(all9(true)));
  }
  const d = R3.find((x) => !inner(x));
  if (d === undefined) {
    if (kq === 'all') return say(true, '三扇门哪把钥匙都打不开。', keyMarks(all9(false)));
    const pick = R3.map((dd) => off(R3.find((k) => N(k, dd)), dd));
    return say(true, `每扇门都有钥匙打不开：${pick.map((p) => `${doorName(p.door)}，${keyName(p.key)} 打不开`).join('；')}。`, keyMarks(pick));
  }
  if (kq === 'all') {
    const k = R3.find((x) => O(x, d));
    return say(false, `${doorName(d)}能用${keyName(k)} 打开。`, keyMarks([on(k, d)]));
  }
  return say(false, `${doorName(d)}，三把钥匙都能打开。`, keyMarks(R3.map((k) => on(k, d))));
}
// 每把钥匙各能开哪几扇门
const doorsOf = (w, k) => R3.filter((d) => opens(w)(k, d));

const LEVELS = [
  {
    id: 'L1', mode: 'build', name: '倒垃圾', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x 代表宿舍里的任何一个人；Trash x 表示 x 倒过垃圾。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '宿舍里，没有谁没倒过垃圾。',
    blocks: [
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build: (c) => Q(c.who.q, 'x', 'person', c.what.id === 'did' ? atom('Trash', 'x') : not(atom('Trash', 'x'))),
    intent: all('x', 'person', atom('Trash', 'x')),
    reason(c, w) {
      const did = (i) => has(w, TA, 'Trash', i);
      const yes = c.what.id === 'did';
      const ok = (i) => (yes ? did(i) : !did(i));
      const pos = yes ? '倒过垃圾' : '没倒过垃圾';
      const neg = yes ? '没倒过垃圾' : '倒过垃圾';
      if (c.who.q === 'all') {
        const bad = R3.filter((i) => !ok(i));
        return bad.length ? say(false, `${joinAnd(bad.map(P))}${neg}。`) : say(true, `三个人都${pos}。`);
      }
      const good = R3.filter(ok);
      return good.length ? say(true, `${P(good[0])}${pos}，有一个人就够了。`) : say(false, `三个人都${neg}。`);
    },
    intentReason(w) {
      const no = R3.filter((i) => !has(w, TA, 'Trash', i));
      if (!no.length) return say(true, '三个人都倒过垃圾。');
      return say(false, no.length === 3 ? '三个人都没倒过垃圾。' : `${joinAnd(no.map(P))}没倒过垃圾。`);
    },
    hints: ['“没有谁没倒过垃圾”里有两个“没”。两个“没”抵消以后，意思是什么？', '“没有谁没倒过”，就是一个都不少。'],
    describe(w) {
      const did = R3.filter((i) => has(w, TA, 'Trash', i));
      const no = R3.filter((i) => !has(w, TA, 'Trash', i));
      if (!no.length) return '三个人都倒过垃圾。';
      if (!did.length) return '三个人都没倒过垃圾。';
      return `${joinAnd(did.map(P))}倒过垃圾，${joinAnd(no.map(P))}没倒过。`;
    },
  },
  {
    id: 'L2', mode: 'build', name: '同一把钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '所有的门，用同一把钥匙就能全部打开。',
    ...KEY_PUZZLE,
    intent: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intentReason: (w) => reasonKeys('kd', 'ex', 'all', w),
    describe: describeKeys,
    hints: ['原话说的是一把钥匙管所有的门，还是每扇门各有各的钥匙？', '先说钥匙，再说门。'],
    // 最常见的错误（先说门）用“三把钥匙各开一扇门”展示
    prefer: { 'dA+kE': 273 },
  },
  {
    id: 'L3', mode: 'build', name: '送礼物', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift x y 表示 x 给 y 送过礼物；y ≠ x 表示 y 不是 x 自己。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。也有人顺手给自己买了一份，但给自己买的不算送礼。',
    original: '每个人都送过礼物。',
    blocks: [
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'any', group: 'whom', text: '给某个人（自己也算）' },
      { id: 'every', group: 'whom', text: '给其他每一个人' },
      { id: 'other', group: 'whom', text: '给另一个人' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'whom', accepts: ['whom'], hint: '给谁' }],
    segments: () => [{ slot: 'who' }, { slot: 'whom' }, '送过礼物。'],
    build(c) {
      const body = c.whom.id === 'other' ? ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))
        : c.whom.id === 'any' ? ex('y', 'person', atom('Gift', 'x', 'y'))
          : all('y', 'person', imp(neq('y', 'x'), atom('Gift', 'x', 'y')));
      return Q(c.who.q, 'x', 'person', body);
    },
    intent: all('x', 'person', ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))),
    reason(c, w) {
      const G = (x, y) => has(w, GA, 'Gift', x, y);
      const others = (x) => R3.filter((y) => y !== x);
      const toOther = (x) => others(x).some((y) => G(x, y));
      const pred = { other: toOther, any: (x) => R3.some((y) => G(x, y)), every: (x) => others(x).every((y) => G(x, y)) }[c.whom.id];
      const sent = (x, y) => arrow(x, y, true);
      const missing = (x, y) => arrow(x, y, false);
      // 每个人各标出一份送出的礼物（先找送给别人的，没有才算给自己的）
      const oneGift = (x) => {
        const y = others(x).find((z) => G(x, z));
        return sent(x, y === undefined ? x : y);
      };
      if (c.who.q === 'all') {
        const x = R3.find((i) => !pred(i));
        if (x === undefined) {
          if (c.whom.id === 'other') return say(true, '每个人都给别人送过礼物。', giftMarks(R3.map(oneGift)));
          if (c.whom.id === 'every') return say(true, '每个人都给另外两个人送过礼物。', giftMarks(R3.flatMap((i) => others(i).map((y) => sent(i, y)))));
          const selfOnly = R3.filter((i) => !toOther(i));
          const marks = giftMarks(R3.map(oneGift));
          return selfOnly.length
            ? say(true, `每个人都送过礼物。${joinAnd(selfOnly.map(P))}是送给自己的，按这句话也算数。`, marks)
            : say(true, '每个人都送过礼物。', marks);
        }
        if (c.whom.id === 'every') {
          const y = others(x).find((z) => !G(x, z));
          return say(false, `${P(x)}没给${P(y)}送过礼物。`, giftMarks([missing(x, y)]));
        }
        if (c.whom.id === 'any') return say(false, `${P(x)}谁也没送过礼物。`, giftMarks(R3.map((y) => missing(x, y))));
        const miss = others(x).map((y) => missing(x, y));
        return G(x, x)
          ? say(false, `${P(x)}只给自己买过礼物，没给别人送过。`, giftMarks([sent(x, x), ...miss]))
          : say(false, `${P(x)}没给别人送过礼物。`, giftMarks(miss));
      }
      const x = R3.find(pred);
      if (x !== undefined) {
        if (c.whom.id === 'every') return say(true, `${P(x)}给另外两个人都送过礼物，有一个人这样就够了。`, giftMarks(others(x).map((y) => sent(x, y))));
        if (c.whom.id === 'any') {
          const y = R3.find((z) => G(x, z));
          return say(true, `${P(x)}给${y === x ? '自己' : P(y)}送过礼物，有一个人送过就够了。`, giftMarks([sent(x, y)]));
        }
        const y = others(x).find((z) => G(x, z));
        return say(true, `${P(x)}给${P(y)}送过礼物，有一个人送过就够了。`, giftMarks([sent(x, y)]));
      }
      if (c.whom.id === 'every') return say(false, '没有谁给另外两个人都送过礼物。', giftMarks(R3.map((i) => missing(i, others(i).find((z) => !G(i, z))))));
      if (c.whom.id === 'any') return say(false, '谁都没送过礼物。');
      return say(false, '没有谁给别人送过礼物。');
    },
    intentReason(w) {
      const G = (x, y) => has(w, GA, 'Gift', x, y);
      const others = (x) => R3.filter((y) => y !== x);
      const bad = R3.filter((x) => !others(x).some((y) => G(x, y)));
      if (!bad.length) return say(true, '每个人都给别人送过礼物。', giftMarks(R3.map((x) => arrow(x, others(x).find((y) => G(x, y)), true))));
      const selfOnly = bad.filter((x) => G(x, x));
      const who = bad.length === 3 ? '三个人都' : joinAnd(bad.map(P));
      // 三个人都没送时只标给自己买的那几份，免得满屏都是“没送”的箭头
      const marks = [
        ...selfOnly.map((x) => arrow(x, x, true)),
        ...(bad.length < 3 ? bad.flatMap((x) => others(x).map((y) => arrow(x, y, false))) : []),
      ];
      return say(false, `${who}没给别人送过礼物${selfOnly.length ? `（${joinAnd(selfOnly.map(P))}只给自己买过，不算）` : ''}。`, marks.length ? giftMarks(marks) : undefined);
    },
    hints: ['给自己买的不算送礼。', '原话只要求每个人都给别人送过，不用送给所有人。'],
    describe: describeGifts,
  },
  {
    id: 'L4', mode: 'build', name: '迟到罚款', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '没有谁迟到了却没交罚款。',
    ...LATE_PUZZLE,
    intent: all('x', 'person', imp(atom('Late', 'x'), atom('Paid', 'x'))),
    intentReason(w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const late = R3.filter(L);
      const bad = late.filter((x) => !Pd(x));
      if (bad.length) return say(false, `${joinAnd(bad.map(P))}迟到了，却没交罚款。`);
      if (!late.length) return say(true, '这里没有人迟到，自然没有谁迟到了却没交罚款。');
      return say(true, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}交了罚款。`);
    },
    hints: ['原话只说迟到的人。没迟到的人交没交罚款，原话都不管。', '“没有谁迟到了却没交罚款”，就是迟到的人一个不落，都交了罚款。'],
  },
  // ---------- 第 5–8 关（2026-12-13 加）：id 按做出来的先后编，第几关看在 LEVELS 里的位置 ----------
  {
    id: 'L7', mode: 'build', name: '谁交了罚款', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '只有迟到的人，才交了罚款。',
    ...LATE_PUZZLE,
    intent: all('x', 'person', imp(atom('Paid', 'x'), atom('Late', 'x'))),
    intentReason(w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const paid = R3.filter(Pd);
      const bad = paid.filter((x) => !L(x));
      if (bad.length) return say(false, `${joinAnd(bad.map(P))}交了罚款，却没迟到。`);
      if (!paid.length) return say(true, '这里没有人交罚款，原话挑不出毛病。');
      return say(true, `交了罚款的${joinAnd(paid.map(P))}${paid.length > 1 ? '都' : ''}迟到了。`);
    },
    hints: ['迟到了却没交罚款，原话管不管？交了罚款却没迟到呢？', '“只有迟到的人才交了罚款”，就是说：交了罚款的人，都是迟到的人。'],
  },
  {
    id: 'L8', mode: 'build', name: '没用的钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '没有哪把钥匙，是一扇门都打不开的。',
    ...KEY_PUZZLE,
    intent: all('k', 'key', ex('d', 'door', atom('Opens', 'k', 'd'))),
    intentReason: (w) => reasonKeys('kd', 'all', 'ex', w),
    hints: ['把话正过来说：每把钥匙，至少能打开几扇门？', '先说钥匙，再说门。'],
    // 最容易犯的错（先说门）用“每扇门都有钥匙开，可钥匙 C 一扇都开不了”展示
    prefer: { 'dA+kE': 21 },
  },
  {
    id: 'L9', mode: 'build', name: '下雨天', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿；¬ 表示“不”。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '我们记下了周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，地上都是湿的。',
    blocks: [
      { id: 'wetD', group: 'day', text: '地上湿的日子', topic: 'ground', c: true },
      { id: 'noRainD', group: 'day', text: '没下雨的日子', topic: 'rain', c: false },
      { id: 'dryD', group: 'day', text: '地上干的日子', topic: 'ground', c: false },
      { id: 'rainD', group: 'day', text: '下雨的日子', topic: 'rain', c: true },
      { id: 'rained', group: 'what', text: '都下了雨', topic: 'rain', v: true },
      { id: 'noRain', group: 'what', text: '都没下雨', topic: 'rain', v: false },
      { id: 'dry', group: 'what', text: '地上都是干的', topic: 'ground', v: false },
    ],
    slots: [{ id: 'day', accepts: ['day'], hint: '哪些日子' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    valid: (c) => c.day.topic !== c.what.topic,
    invalidMsg: '要一块说下没下雨、一块说地上湿不湿，才能拼成一句话。',
    segments: () => [{ slot: 'day' }, '，', { slot: 'what' }, '。'],
    build(c) {
      const lit = (topic, v) => { const a = atom(topic === 'rain' ? 'Rain' : 'Wet', 't'); return v ? a : not(a); };
      return all('t', 'day', imp(lit(c.day.topic, c.day.c), lit(c.what.topic, c.what.v)));
    },
    intent: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    reason: (c, w) => reasonRainRule(c.day.topic, c.day.c, c.what.topic, c.what.v, w),
    intentReason: (w) => reasonRainRule('rain', true, 'ground', true, w, '原话'),
    describe: describeRain,
    hints: ['积木里没有“地上都是湿的”，得换个说法。下雨了地上就湿，那地上是干的，说明那天怎么样？', '从“地上干的日子”说起。'],
    // 倒过来说（地上湿的日子都下了雨 / 没下雨的日子地上都是干的）最容易错，用“周二没下雨，地上却湿了”展示
    prefer: { 'wetD+rained': 25, 'noRainD+dry': 25 },
    penalty: (w) => (R3.some(rainOf(w)) ? 0 : 100) + (R3.some(wetOf(w)) ? 0 : 50),
  },
  {
    id: 'L10', mode: 'build', name: '有来有往', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y、z 代表人；Gift x y 表示 x 给 y 送过礼物；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。也有人顺手给自己买了一份，但给自己买的不算送礼。',
    original: '送出去的礼物，都有回礼。',
    blocks: [
      { id: 'gave', group: 'who', text: '每个送过别人礼物的人' },
      { id: 'all', group: 'who', text: '每个人' },
      { id: 'got', group: 'who', text: '每个收到过别人礼物的人' },
      { id: 'back', group: 'what', text: '都给送他礼物的人回了礼' },
      { id: 'gotW', group: 'what', text: '都收到过别人礼物' },
      { id: 'gaveW', group: 'what', text: '都送过别人礼物' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.id === 'all' ? '' : '，', { slot: 'what' }, '。'],
    build(c) {
      const gift = (a, b) => atom('Gift', a, b);
      const pred = {
        back: all('z', 'person', imp(neq('z', 'y'), imp(gift('z', 'y'), gift('y', 'z')))),
        gaveW: ex('z', 'person', and(neq('z', 'y'), gift('y', 'z'))),
        gotW: ex('z', 'person', and(neq('z', 'y'), gift('z', 'y'))),
      }[c.what.id];
      if (c.who.id === 'all') return all('y', 'person', pred);
      const cond = c.who.id === 'got' ? ex('x', 'person', and(neq('x', 'y'), gift('x', 'y'))) : ex('x', 'person', and(neq('x', 'y'), gift('y', 'x')));
      return all('y', 'person', imp(cond, pred));
    },
    intent: all('y', 'person', all('x', 'person', imp(neq('x', 'y'), imp(atom('Gift', 'x', 'y'), atom('Gift', 'y', 'x'))))),
    reason(c, w) {
      const H = giftsOf(w);
      const sub = c.who.id;
      const what = c.what.id;
      if (sub === 'got' && what === 'gotW') return say(true, '这句话说了等于没说：收到过别人礼物的人，当然收到过别人礼物，怎么摆都成立。');
      if (sub === 'gave' && what === 'gaveW') return say(true, '这句话说了等于没说：送过别人礼物的人，当然送过别人礼物，怎么摆都成立。');
      const inS = { got: (y) => H.from(y).length > 0, gave: (y) => H.to(y).length > 0, all: () => true }[sub];
      const ok = { back: (y) => !H.owe(y).length, gaveW: (y) => H.to(y).length > 0, gotW: (y) => H.from(y).length > 0 }[what];
      const S = R3.filter(inS);
      const y = S.find((v) => !ok(v));
      if (y !== undefined) {
        if (what === 'back') {
          const x = H.owe(y)[0];
          const marks = [arrow(x, y, true), arrow(y, x, false)];
          if (sub === 'gave') return say(false, `${P(y)}送过别人礼物，也收到了${P(x)}的礼物，却没给${P(x)}回礼。`, giftMarks([arrow(y, H.to(y)[0], true), ...marks]));
          return say(false, `${P(y)}收到了${P(x)}的礼物，却没给${P(x)}回礼。`, giftMarks(marks));
        }
        if (what === 'gaveW') {
          const none = H.others(y).map((z) => arrow(y, z, false));
          if (sub === 'got') { const x = H.from(y)[0]; return say(false, `${P(y)}收到过${P(x)}的礼物，自己却没送过别人礼物。`, giftMarks([arrow(x, y, true), ...none])); }
          return H.G(y, y)
            ? say(false, `${P(y)}只给自己买过礼物，没送过别人。`, giftMarks([arrow(y, y, true), ...none]))
            : say(false, `${P(y)}没送过别人礼物。`, giftMarks(none));
        }
        const none = H.others(y).map((x) => arrow(x, y, false));
        if (sub === 'gave') { const z = H.to(y)[0]; return say(false, `${P(y)}送过${P(z)}礼物，自己却没收到过别人的礼物。`, giftMarks([arrow(y, z, true), ...none])); }
        return say(false, `${P(y)}没收到过别人的礼物。`, giftMarks(none));
      }
      if (!S.length) return say(true, `这里谁也没${sub === 'got' ? '收到过别人的礼物' : '送过别人礼物'}，所以这句话挑不出毛病。`);
      const who = sub === 'all' ? '三个人' : `${sub === 'got' ? '收到过别人礼物' : '送过别人礼物'}的${joinAnd(S.map(P))}`;
      const many = S.length > 1 ? '都' : '';
      if (what === 'gaveW') return say(true, `${who}${many}送过别人礼物。`, giftMarks(S.map((v) => arrow(v, H.to(v)[0], true))));
      if (what === 'gotW') return say(true, `${who}${many}收到过别人礼物。`, giftMarks(S.map((v) => arrow(H.from(v)[0], v, true))));
      const ps = H.pairs(S);
      if (sub === 'gave') {
        return ps.length
          ? say(true, `送过别人礼物的人，收到的礼物都回了礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)))
          : say(true, `${who}${many}没收到过别人的礼物，不欠谁的回礼。`);
      }
      return ps.length
        ? say(true, `收到的礼物都回了礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)))
        : say(true, '这里谁也没收到过别人的礼物，自然不欠谁的回礼。');
    },
    intentReason(w) {
      const H = giftsOf(w);
      const y = R3.find((v) => H.owe(v).length);
      if (y !== undefined) {
        const x = H.owe(y)[0];
        return say(false, `${P(x)}送给${P(y)}的礼物，没有回礼。`, giftMarks([arrow(x, y, true), arrow(y, x, false)]));
      }
      const ps = H.pairs();
      if (!ps.length) return say(true, '这里谁也没给别人送过礼物，原话挑不出毛病。');
      return say(true, `送出去的礼物都有回礼：${pairText(ps)}。`, giftMarks(pairMarks(ps)));
    },
    describe: describeGifts,
    hints: ['回礼，是收礼的人回送给送礼的人。收到别的什么人的礼物，不算回礼。', '小明送小红，小红送小刚，小刚送小明：每个人都送了礼、也收到了礼，可没有一份是回礼。'],
    // 最容易犯的错（收了礼的人也送过礼）用三个人转圈送礼展示
    prefer: { 'got+gaveW': 98, 'gave+gotW': 98 },
    penalty: (w) => (R3.some((x) => R3.some((y) => x !== y && has(w, GA, 'Gift', x, y))) ? 0 : 100),
  },
  {
    id: 'L5', mode: 'hunt', name: '挑错：钥匙', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '还是那三把钥匙和三扇门。',
    original: '每扇门都有钥匙能打开。',
    aiIntro: '这回换我来说。这句话的意思，我是这么理解的：',
    aiSays: '有一把钥匙，每一扇门它都能打开。',
    ai: ex('k', 'key', all('d', 'door', atom('Opens', 'k', 'd'))),
    intent: all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd'))),
    goal: '点格子摆出一种情况：原话成立，较真的说法却不成立。',
    intentReason: (w) => reasonKeys('dk', 'ex', 'all', w),
    aiReason: (w) => reasonKeys('kd', 'ex', 'all', w),
    describe: describeKeys,
    fixSays: '每一扇门，都有一把钥匙能打开它。',
    winText: () => '每扇门都有钥匙能开，原话成立；可没有一把钥匙能打开全部的门，较真的说法就不成立了。原话说的是“每扇门各有钥匙”，较真却理解成了“有一把钥匙开所有门”。',
    hints: ['先让每扇门都有钥匙能开。', '再想想：能不能每扇门都有钥匙开，但没有哪一把钥匙能把三扇门全打开？'],
  },
  {
    id: 'L6', mode: 'hunt', name: '挑错：下雨', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '我们记下了周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，地上都是湿的。',
    aiIntro: '这句也交给我。它的意思是：',
    aiSays: '地上湿的日子，都下过雨。',
    ai: all('t', 'day', imp(atom('Wet', 't'), atom('Rain', 't'))),
    intent: all('t', 'day', imp(atom('Rain', 't'), atom('Wet', 't'))),
    goal: '点按钮摆出三天的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const rain = R3.filter(R);
      const bad = rain.filter((t) => !W(t));
      if (bad.length) return say(false, `${joinAnd(bad.map((t) => DAYS[t]))}下了雨，地上却是干的。`);
      if (!rain.length) return say(true, '这三天都没下雨，原话挑不出毛病。');
      return say(true, `下雨的${joinAnd(rain.map((t) => DAYS[t]))}，地上${rain.length > 1 ? '都' : ''}是湿的。`);
    },
    aiReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const wet = R3.filter(W);
      const bad = wet.filter((t) => !R(t));
      if (bad.length) return say(false, `${joinAnd(bad.map((t) => DAYS[t]))}地上是湿的，却没下雨。`);
      if (!wet.length) return say(true, '这三天地上都是干的，较真的说法挑不出毛病。');
      return say(true, `地上湿的${joinAnd(wet.map((t) => DAYS[t]))}${wet.length > 1 ? '都' : ''}下过雨。`);
    },
    describe(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      return R3.map((t) => `${DAYS[t]}${R(t) ? '下雨' : '没下雨'}，地上${W(t) ? '湿' : '干'}`).join('；') + '。';
    },
    fixSays: '下雨的日子，地上都是湿的；但地上湿，不一定是下了雨。',
    winText(w, intentTrue) {
      const R = rainOf(w);
      const W = wetOf(w);
      if (intentTrue) {
        const t = R3.find((d) => W(d) && !R(d));
        return `${DAYS[t]}没下雨，地上却湿了（比如洒水车刚开过）。原话成立，较真的说法却不成立：它把“下雨，地就湿”说反了。`;
      }
      const t = R3.find((d) => R(d) && !W(d));
      return `${DAYS[t]}下了雨，地上却是干的。原话不成立，较真的说法却成立：它把“下雨，地就湿”说反了。`;
    },
    hints: ['地上湿了，一定是因为下雨吗？', '摆一天：没下雨，地上却是湿的。'],
  },
  // ---------- 第二章：第 11–20 关（2026-12-14 加） ----------
  {
    id: 'L11', mode: 'build', name: '不是每个人', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x 代表宿舍里的任何一个人；Trash x 表示 x 倒过垃圾；¬ 表示“不”。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '不是每个人都倒过垃圾。',
    blocks: [
      { id: 'all', group: 'who', text: '每个人都', q: 'all' },
      { id: 'some', group: 'who', text: '有人', q: 'ex' },
      { id: 'none', group: 'who', text: '没有人', q: 'none' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build(c) {
      const lit = trashLit(c.what.id === 'did')('x');
      if (c.who.q === 'all') return all('x', 'person', lit);
      if (c.who.q === 'ex') return ex('x', 'person', lit);
      return not(ex('x', 'person', lit));
    },
    intent: not(all('x', 'person', atom('Trash', 'x'))),
    reason(c, w) {
      const T = trashOf(w);
      const yes = c.what.id === 'did';
      const ok = (i) => (yes ? T(i) : !T(i));
      const pos = yes ? '倒过垃圾' : '没倒过垃圾';
      const neg = yes ? '没倒过垃圾' : '倒过垃圾';
      const good = R3.filter(ok);
      const bad = R3.filter((i) => !ok(i));
      const them = (list) => (list.length === 3 ? '三个人都' : `${joinAnd(list.map(P))}${list.length > 1 ? '都' : ''}`);
      if (c.who.q === 'all') return bad.length ? say(false, `${them(bad)}${neg}。`) : say(true, `三个人都${pos}。`);
      if (c.who.q === 'ex') return good.length ? say(true, `${P(good[0])}${pos}，有一个人就够了。`) : say(false, `三个人都${neg}。`);
      return good.length ? say(false, `${them(good)}${pos}。`) : say(true, `三个人都${neg}，确实没有人${pos}。`);
    },
    intentReason(w) {
      const no = R3.filter((i) => !trashOf(w)(i));
      if (!no.length) return say(false, '三个人都倒过垃圾。');
      if (no.length === 3) return say(true, '三个人都没倒过垃圾，当然不是每个人都倒过。');
      return say(true, `${joinAnd(no.map(P))}${no.length > 1 ? '都' : ''}没倒过垃圾，所以不是每个人都倒过。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    hints: ['“不是每个人都倒过”，和“每个人都没倒过”一样吗？', '只要有一个人没倒过垃圾，就不是每个人都倒过了。'],
  },
  {
    id: 'L12', mode: 'build', name: '漏网之鱼', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x 代表班里的任何一个人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款；¬ 表示“不”。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '小明、小红、小刚在一个班。班长记下了这周谁迟到了、谁交了罚款。',
    original: '迟到的人，并不是个个都交了罚款。',
    blocks: [
      { id: 'lateEx', group: 'who', text: '有个迟到的人', q: 'ex', late: true },
      { id: 'lateAll', group: 'who', text: '每个迟到的人', q: 'all', late: true },
      { id: 'some', group: 'who', text: '有人', q: 'ex', late: false },
      { id: 'all', group: 'who', text: '每个人', q: 'all', late: false },
      { id: 'paid', group: 'what', text: '交了罚款' },
      { id: 'unpaid', group: 'what', text: '没交罚款' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
    build(c) {
      const pred = c.what.id === 'paid' ? atom('Paid', 'x') : not(atom('Paid', 'x'));
      if (c.who.late) return c.who.q === 'all' ? all('x', 'person', imp(atom('Late', 'x'), pred)) : ex('x', 'person', and(atom('Late', 'x'), pred));
      return Q(c.who.q, 'x', 'person', pred);
    },
    intent: not(all('x', 'person', imp(atom('Late', 'x'), atom('Paid', 'x')))),
    reason(c, w) {
      const L = lateOf(w);
      const Pd = paidOf(w);
      const yes = c.what.id === 'paid';
      const ok = (x) => (yes ? Pd(x) : !Pd(x));
      const pw = yes ? '交了罚款' : '没交罚款';
      const nw = yes ? '没交罚款' : '交了罚款';
      const S = c.who.late ? R3.filter(L) : R3;
      if (c.who.q === 'all') {
        const x = S.find((i) => !ok(i));
        if (x !== undefined) return say(false, c.who.late ? `${P(x)}迟到了，却${nw}。` : `${P(x)}${nw}。`);
        if (!S.length) return say(true, '这里没有人迟到，所以这句话挑不出毛病。');
        return say(true, c.who.late ? `迟到的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${pw}。` : `三个人都${pw}。`);
      }
      const x = S.find(ok);
      if (x !== undefined) return say(true, c.who.late ? `${P(x)}迟到了，${yes ? '也交了罚款' : '没交罚款'}，有一个人就够了。` : `${P(x)}${pw}，有一个人就够了。`);
      if (!S.length) return say(false, '这里没有人迟到。');
      return say(false, c.who.late ? `迟到的${joinAnd(S.map(P))}${S.length > 1 ? '都' : ''}${nw}。` : `三个人都${nw}。`);
    },
    intentReason(w) {
      const late = R3.filter(lateOf(w));
      const bad = late.filter((x) => !paidOf(w)(x));
      if (bad.length) return say(true, `${joinAnd(bad.map(P))}迟到了，却没交罚款。`);
      if (!late.length) return say(false, '这里没有人迟到，也就说不上“迟到的人里有人没交罚款”。');
      return say(false, late.length > 1 ? `迟到的${joinAnd(late.map(P))}个个都交了罚款。` : `迟到的只有${P(late[0])}，他交了罚款。`);
    },
    describe: LATE_PUZZLE.describe,
    penalty: LATE_PUZZLE.penalty,
    hints: ['原话不是说迟到的人都没交，只是说没有个个都交。', '只要有一个迟到的人没交罚款，原话就成立了。'],
  },
  {
    id: 'L13', mode: 'hunt', name: '挑错：也有人', worlds: 64, atoms: LA, view: 'late',
    leanNote: 'x、y 代表班里的人；Late x 表示 x 迟到了，Paid x 表示 x 交了罚款。',
    countNote: '三个人各自迟没迟到、交没交罚款，一共 2⁶ = 64 种情况',
    scene: '还是那个班，班长记下了这周谁迟到了、谁交了罚款。',
    original: '有人迟到了，也有人交了罚款。',
    aiIntro: '这句我来说，意思就是：',
    aiSays: '有人迟到了，也交了罚款。',
    ai: ex('x', 'person', and(atom('Late', 'x'), atom('Paid', 'x'))),
    intent: and(ex('x', 'person', atom('Late', 'x')), ex('y', 'person', atom('Paid', 'y'))),
    goal: '点按钮摆出三个人的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const late = R3.filter(lateOf(w));
      const paid = R3.filter(paidOf(w));
      if (!late.length && !paid.length) return say(false, '这里没有人迟到，也没有人交罚款。');
      if (!late.length) return say(false, '这里没有人迟到。');
      if (!paid.length) return say(false, '这里没有人交罚款。');
      const x = late[0];
      const y = paid.find((i) => i !== x);
      return say(true, y === undefined ? `${P(x)}迟到了，也交了罚款。` : `${P(x)}迟到了，${P(y)}交了罚款。`);
    },
    aiReason(w) {
      const late = R3.filter(lateOf(w));
      const x = late.find(paidOf(w));
      if (x !== undefined) return say(true, `${P(x)}迟到了，也交了罚款。`);
      if (!late.length) return say(false, '这里没有人迟到。');
      return say(false, `迟到的${joinAnd(late.map(P))}${late.length > 1 ? '都' : ''}没交罚款。`);
    },
    describe: LATE_PUZZLE.describe,
    fixSays: '有人迟到了，也有人交了罚款，但不一定是同一个人。',
    winText(w) {
      const late = R3.filter(lateOf(w));
      const paid = R3.filter(paidOf(w));
      return `${P(late[0])}迟到了，${P(paid[0])}交了罚款，原话成立；可迟到的人${late.length > 1 ? '都' : ''}没交罚款，较真的说法就不成立了。“有人迟到”和“有人交罚款”，说的可以是两个不同的人。`;
    },
    hints: ['迟到的人和交罚款的人，一定是同一个人吗？', '摆一个人迟到了、没交罚款，另一个人准时到了、却交了罚款。'],
  },
  {
    id: 'L14', mode: 'build', name: '不止一个', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x、y、z 代表宿舍里的人；Trash x 表示 x 倒过垃圾；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '小明、小红、小刚住一间宿舍。',
    original: '倒过垃圾的，不止一个人。',
    blocks: [
      { id: 'only1', group: 'who', text: '只有一个人' },
      { id: 'exactly2', group: 'who', text: '正好两个人' },
      { id: 'atLeast2', group: 'who', text: '至少两个人' },
      { id: 'all', group: 'who', text: '每个人都' },
      { id: 'did', group: 'what', text: '倒过垃圾' },
      { id: 'didnt', group: 'what', text: '没倒过垃圾' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '几个人' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: () => [{ slot: 'who' }, { slot: 'what' }, '。'],
    build(c) {
      const lit = trashLit(c.what.id === 'did');
      return { atLeast2, exactly2, only1: exactly1, all: (f) => all('x', 'person', f('x')) }[c.who.id](lit);
    },
    intent: atLeast2(trashLit(true)),
    reason: (c, w) => reasonCount(c.who.id, c.what.id === 'did', w),
    intentReason(w) {
      const { n, text } = trashCount(w, true);
      return say(n >= 2, n ? `${text}，${n >= 2 ? '不止一个人' : '只有一个人'}。` : `${text}。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    hints: ['“不止一个”，可以是三个吗？', '三个人都倒过，也算“不止一个”。'],
    // 最容易犯的错（正好两个人）用“三个人都倒过”展示
    prefer: { 'exactly2+did': 7 },
  },
  {
    id: 'L15', mode: 'hunt', name: '挑错：最多一个', worlds: 8, atoms: TA, view: 'trash',
    leanNote: 'x、y 代表宿舍里的人；Trash x 表示 x 倒过垃圾；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '三个人各自倒没倒过垃圾，一共 2×2×2 = 8 种情况',
    scene: '还是那间宿舍。',
    original: '没倒过垃圾的，最多一个人。',
    aiIntro: '这句简单，意思就是：',
    aiSays: '正好有一个人没倒过垃圾。',
    ai: exactly1(trashLit(false)),
    intent: atMost1(trashLit(false)),
    goal: '点按钮摆出三个人的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const { n, text } = trashCount(w, false);
      if (n === 0) return say(true, `${text}，没倒过的一个都没有，没超过一个。`);
      if (n === 1) return say(true, `${text}，没倒过的只有一个人。`);
      return say(false, `${text}，没倒过的有${NUM[n]}个人，超过一个了。`);
    },
    aiReason(w) {
      const { n, text } = trashCount(w, false);
      if (n === 1) return say(true, `${text}，没倒过的正好一个人。`);
      if (n === 0) return say(false, `${text}，没倒过的一个都没有，不是正好一个。`);
      return say(false, `${text}，没倒过的有${NUM[n]}个人，不是正好一个。`);
    },
    describe: (w) => LEVELS.find((L) => L.id === 'L1').describe(w),
    fixSays: '没倒过垃圾的，要么一个都没有，要么只有一个人。',
    winText: () => '三个人都倒过垃圾，没倒过的一个都没有。原话成立：“最多一个”也包括一个都没有；较真的说法却不成立：它把“最多一个”当成了“正好一个”。',
    // 没抓到时多说一句引导（结果面板里，接在“两句话都……看不出区别”后面）。it、at：这种情况下原话、较真的说法成不成立（Lean 算的）。
    // 2026-12-19 的试玩里，三个人有两个先交了“三个人都没倒过”：较真的说法不成立了，可原话也不成立
    nudge: (w, it) => (it ? '“最多一个”除了正好一个，还包括哪种情况？' : '没倒过的超过一个，原话也不成立了。要抓到较真，得让原话成立、较真的说法不成立。'),
    hints: ['“最多一个”，能不能是零个？', '摆三个人都倒过垃圾。'],
  },
  {
    id: 'L16', mode: 'hunt', name: '挑错：正好一扇', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d、e 代表门；Opens k d 表示钥匙 k 能打开门 d；¬ 表示“不”。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '还是那三把钥匙和三扇门。',
    original: '每把钥匙，都正好能开一扇门。',
    aiIntro: '我来说：',
    aiSays: '每把钥匙，都至少能开一扇门。',
    ai: all('k', 'key', ex('d', 'door', atom('Opens', 'k', 'd'))),
    intent: all('k', 'key', ex('d', 'door', and(atom('Opens', 'k', 'd'), all('e', 'door', imp(neq('e', 'd'), not(atom('Opens', 'k', 'e'))))))),
    goal: '点格子摆出一种情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const k = R3.find((x) => doorsOf(w, x).length !== 1);
      if (k === undefined) {
        const ds = R3.map((x) => doorsOf(w, x)[0]);
        return say(true, R3.map((x) => `${keyName(x)} 只开 ${doorName(ds[x])}`).join('，') + '。', keyMarks(R3.map((x) => cell(x, ds[x], true))));
      }
      const ds = doorsOf(w, k);
      if (!ds.length) return say(false, `${keyName(k)} 一扇门都打不开。`, keyMarks(R3.map((d) => cell(k, d, false))));
      return say(false, `${keyName(k)} 能开 ${ds.map((d) => DOORS[d]).join('、')} 号门，不止一扇。`, keyMarks(ds.map((d) => cell(k, d, true))));
    },
    aiReason: (w) => reasonKeys('kd', 'all', 'ex', w),
    describe: describeKeys,
    fixSays: '每把钥匙都能开一扇门，而且只能开这一扇。',
    winText(w) {
      const k = R3.find((x) => doorsOf(w, x).length > 1);
      return `${keyName(k)} 能开 ${doorsOf(w, k).map((d) => DOORS[d]).join('、')} 号门，不止一扇，原话不成立；可每把钥匙都至少能开一扇门，较真的说法成立。它把“正好一扇”说成了“至少一扇”。`;
    },
    hints: ['“正好一扇”和“至少一扇”，差在哪儿？', '先让每把钥匙都能开一扇门，再让其中一把多开一扇。'],
  },
  {
    id: 'L17', mode: 'build', name: '打不开的门', worlds: 512, atoms: KA, view: 'keys',
    leanNote: 'k 代表钥匙，d 代表门；Opens k d 表示钥匙 k 能打开门 d；¬ 表示“不”。',
    countNote: '三把钥匙各自能不能开三扇门，一共 2⁹ = 512 种情况',
    scene: '物业有 A、B、C 三把钥匙，楼里有 1、2、3 号三扇门。',
    original: '不是每扇门，都有钥匙能打开。',
    blocks: [
      ...KEY_PUZZLE.blocks,
      { id: 'cannot', group: 'verb', text: '打不开', open: false },
      { id: 'can', group: 'verb', text: '能打开', open: true },
    ],
    slots: [
      { id: 'a', accepts: ['key', 'door'], hint: '先说' },
      { id: 'b', accepts: ['key', 'door'], hint: '再说' },
      { id: 'c', accepts: ['verb'], hint: '开不开' },
    ],
    valid: (c) => c.a.group !== c.b.group,
    invalidMsg: '要一块说钥匙、一块说门，才能拼成一句话。',
    segments(c) {
      const a = c.a;
      const b = c.b;
      const ok = a && b && a.group !== b.group;
      const mid = ok && a.q === 'all' && b.q === 'ex' ? '，都' : '，';
      let pre = '';
      let post = '';
      if (ok) {
        if (a.group === 'key') pre = b.q === 'all' ? '它都' : '它';
        else { pre = b.q === 'all' ? '都' : ''; post = '它'; }
      }
      return [{ slot: 'a' }, mid, { slot: 'b' }, pre, { slot: 'c' }, post, '。'];
    },
    build(c) {
      const body = c.c.open ? atom('Opens', 'k', 'd') : not(atom('Opens', 'k', 'd'));
      return c.a.group === 'key'
        ? Q(c.a.q, 'k', 'key', Q(c.b.q, 'd', 'door', body))
        : Q(c.a.q, 'd', 'door', Q(c.b.q, 'k', 'key', body));
    },
    intent: not(all('d', 'door', ex('k', 'key', atom('Opens', 'k', 'd')))),
    reason(c, w) {
      const keyFirst = c.a.group === 'key';
      const kb = keyFirst ? c.a : c.b;
      const db = keyFirst ? c.b : c.a;
      return (c.c.open ? reasonKeys : reasonKeysNeg)(keyFirst ? 'kd' : 'dk', kb.q, db.q, w);
    },
    // 原话成立 = “每扇门都有钥匙能开”不成立：解释照搬那句话的，只把成立不成立反过来
    intentReason(w) {
      const r = reasonKeys('dk', 'ex', 'all', w);
      return [!r[0], ...r.slice(1)];
    },
    describe: describeKeys,
    hints: ['“不是每扇门都有钥匙能开”，就是说：有一扇门怎么样？', '先说门，再说钥匙，最后放“打不开”。'],
    // 两种最容易犯的错（每扇门都有钥匙打不开 / 每把钥匙都有门打不开）都用“三把钥匙各开一扇门”展示
    prefer: { 'dA+kE+cannot': 273, 'kA+dE+cannot': 273 },
  },
  {
    id: 'L18', mode: 'hunt', name: '挑错：收礼物', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift x y 表示 x 给 y 送过礼物；x ≠ y 表示 x 和 y 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。给自己买的不算送礼。',
    original: '每个人都收到过别人送的礼物。',
    aiIntro: '这句我会，意思是：',
    aiSays: '每个人都给别人送过礼物。',
    ai: all('x', 'person', ex('y', 'person', and(neq('y', 'x'), atom('Gift', 'x', 'y')))),
    intent: all('y', 'person', ex('x', 'person', and(neq('x', 'y'), atom('Gift', 'x', 'y')))),
    goal: '点格子摆出谁给谁送过礼物，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const H = giftsOf(w);
      const y = R3.find((v) => !H.from(v).length);
      if (y === undefined) {
        return say(true, `每个人都收到过别人送的礼物：${R3.map((v) => `${P(v)}收到过${P(H.from(v)[0])}的`).join('，')}。`, giftMarks(R3.map((v) => arrow(H.from(v)[0], v, true))));
      }
      const none = H.others(y).map((x) => arrow(x, y, false));
      return H.G(y, y)
        ? say(false, `${P(y)}只有自己给自己买的礼物，没收到过别人送的。`, giftMarks([arrow(y, y, true), ...none]))
        : say(false, `${P(y)}没收到过别人送的礼物。`, giftMarks(none));
    },
    aiReason: (w) => LEVELS.find((L) => L.id === 'L3').intentReason(w),
    describe: describeGifts,
    fixSays: '每个人，都有别人给他送过礼物。',
    winText(w, intentTrue) {
      const H = giftsOf(w);
      if (intentTrue) {
        const x = R3.find((v) => !H.to(v).length);
        return `每个人都收到过别人送的礼物，原话成立；可${P(x)}没给别人送过礼物，较真的说法就不成立了。收到礼物和送出礼物，是两回事。`;
      }
      const y = R3.find((v) => !H.from(v).length);
      return `每个人都给别人送过礼物，较真的说法成立；可${P(y)}没收到过别人送的礼物，原话就不成立了。收到礼物和送出礼物，是两回事。`;
    },
    hints: ['收到礼物和送出礼物，是一回事吗？', '让一个人只收礼、不送礼：比如小明和小红互相送，小明再送小刚一份。'],
  },
  {
    id: 'L19', mode: 'build', name: '同一个人', worlds: 512, atoms: GA, view: 'gifts',
    leanNote: 'x、y 代表人；Gift y x 表示 y 给 x 送过礼物；y ≠ x 表示 y 和 x 不是同一个人。',
    countNote: '谁给谁送没送过礼物（也算上给自己买的），一共 2⁹ = 512 种情况',
    scene: '过年了，小明、小红、小刚互相送礼物。给自己买的不算送礼。',
    original: '大家都给同一个人送过礼物。',
    blocks: [
      { id: 'every', group: 'who', text: '每个人', q: 'all' },
      { id: 'one', group: 'who', text: '有一个人', q: 'ex' },
      { id: 'fromSome', group: 'what', text: '收到过别人的礼物' },
      { id: 'toAll', group: 'what', text: '给其他每个人送过礼物' },
      { id: 'toSome', group: 'what', text: '给别人送过礼物' },
      { id: 'fromAll', group: 'what', text: '收到过其他每个人的礼物' },
    ],
    slots: [{ id: 'who', accepts: ['who'], hint: '谁' }, { id: 'what', accepts: ['what'], hint: '怎么样' }],
    segments: (c) => [{ slot: 'who' }, c.who && c.who.q === 'all' ? '都' : '', { slot: 'what' }, '。'],
    build(c) {
      const gift = (a, b) => atom('Gift', a, b);
      const pred = {
        fromAll: all('y', 'person', imp(neq('y', 'x'), gift('y', 'x'))),
        fromSome: ex('y', 'person', and(neq('y', 'x'), gift('y', 'x'))),
        toAll: all('y', 'person', imp(neq('y', 'x'), gift('x', 'y'))),
        toSome: ex('y', 'person', and(neq('y', 'x'), gift('x', 'y'))),
      }[c.what.id];
      return Q(c.who.q, 'x', 'person', pred);
    },
    intent: ex('x', 'person', all('y', 'person', imp(neq('y', 'x'), atom('Gift', 'y', 'x')))),
    reason(c, w) {
      const H = giftsOf(w);
      const what = c.what.id;
      const incoming = what === 'fromAll' || what === 'fromSome';
      const every = what === 'fromAll' || what === 'toAll';
      // a 送给 b 的箭头：说收礼时箭头指向 x，说送礼时箭头从 x 出发
      const edge = (x, y, gave) => (incoming ? arrow(y, x, gave) : arrow(x, y, gave));
      const has1 = (x, y) => (incoming ? H.G(y, x) : H.G(x, y));
      const ok = (x) => (every ? H.others(x).every((y) => has1(x, y)) : H.others(x).some((y) => has1(x, y)));
      const verbAll = incoming ? '收到过另外两个人的礼物' : '给另外两个人都送过礼物';
      const verbSome = (x, y) => (incoming ? `收到过${P(y)}的礼物` : `给${P(y)}送过礼物`);
      if (c.who.q === 'ex') {
        const x = R3.find(ok);
        if (x !== undefined) {
          if (every) return say(true, `${P(x)}${verbAll}，有一个人这样就够了。`, giftMarks(H.others(x).map((y) => edge(x, y, true))));
          const y = H.others(x).find((z) => has1(x, z));
          return say(true, `${P(x)}${verbSome(x, y)}，有一个人就够了。`, giftMarks([edge(x, y, true)]));
        }
        if (every) return say(false, `没有谁${verbAll}。`, giftMarks(R3.map((x) => edge(x, H.others(x).find((z) => !has1(x, z)), false))));
        return say(false, incoming ? '谁也没收到过别人的礼物。' : '谁也没给别人送过礼物。');
      }
      const x = R3.find((v) => !ok(v));
      if (x === undefined) {
        if (every) return say(true, `每个人都${verbAll}。`, giftMarks(R3.flatMap((v) => H.others(v).map((y) => edge(v, y, true)))));
        return say(true, `每个人都${incoming ? '收到过别人的礼物' : '给别人送过礼物'}。`, giftMarks(R3.map((v) => edge(v, H.others(v).find((z) => has1(v, z)), true))));
      }
      if (every) {
        const y = H.others(x).find((z) => !has1(x, z));
        return say(false, incoming ? `${P(x)}没收到过${P(y)}的礼物。` : `${P(x)}没给${P(y)}送过礼物。`, giftMarks([edge(x, y, false)]));
      }
      return say(false, incoming ? `${P(x)}没收到过别人的礼物。` : `${P(x)}没给别人送过礼物。`, giftMarks(H.others(x).map((y) => edge(x, y, false))));
    },
    intentReason(w) {
      const H = giftsOf(w);
      const x = R3.find((v) => H.others(v).every((y) => H.G(y, v)));
      if (x !== undefined) return say(true, `${joinAnd(H.others(x).map(P))}都给${P(x)}送过礼物。`, giftMarks(H.others(x).map((y) => arrow(y, x, true))));
      return say(false, '没有谁收到过另外两个人的礼物。', giftMarks(R3.map((v) => arrow(H.others(v).find((y) => !H.G(y, v)), v, false))));
    },
    describe: describeGifts,
    hints: ['“同一个人”：是有一个人，收到了大家的礼物。', '从收礼物的那个人说起。'],
    // 最容易犯的错（每个人都送过、每个人都收到过）用三个人转圈送礼展示
    prefer: { 'every+toSome': 98, 'every+fromSome': 98 },
  },
  {
    id: 'L20', mode: 'hunt', name: '挑错：正好对上', worlds: 64, atoms: RA, view: 'rain',
    leanNote: 't 代表日子；Rain t 表示那天下了雨，Wet t 表示那天地上湿。',
    countNote: '三天各自下没下雨、地上湿不湿，一共 2⁶ = 64 种情况',
    scene: '还是周一到周三，每天下没下雨、地上湿不湿。',
    original: '下雨的日子，正好就是地上湿的日子。',
    aiIntro: '这句和以前那句差不多，意思是：',
    aiSays: '地上湿的日子，都下过雨。',
    ai: all('t', 'day', imp(atom('Wet', 't'), atom('Rain', 't'))),
    intent: all('t', 'day', and(imp(atom('Rain', 't'), atom('Wet', 't')), imp(atom('Wet', 't'), atom('Rain', 't')))),
    goal: '点按钮摆出三天的情况，让原话和较真的说法一个成立、一个不成立。',
    intentReason(w) {
      const R = rainOf(w);
      const W = wetOf(w);
      const bad = R3.find((t) => R(t) !== W(t));
      if (bad !== undefined) return say(false, R(bad) ? `${DAYS[bad]}下了雨，地上却是干的。` : `${DAYS[bad]}没下雨，地上却是湿的。`);
      const rain = R3.filter(R);
      const dry = R3.filter((t) => !R(t));
      if (!dry.length) return say(true, '三天都下了雨，地上也都是湿的。');
      if (!rain.length) return say(true, '三天都没下雨，地上也都是干的。');
      const days = (list) => joinAnd(list.map((t) => DAYS[t]));
      return say(true, `下雨的${days(rain)}地上${rain.length > 1 ? '都' : ''}是湿的，没下雨的${days(dry)}地上${dry.length > 1 ? '都' : ''}是干的。`);
    },
    aiReason: (w) => reasonRainRule('ground', true, 'rain', true, w, '较真的说法'),
    describe: describeRain,
    fixSays: '下雨的日子地上都是湿的，地上湿的日子也都下过雨。',
    winText(w) {
      const t = R3.find((d) => rainOf(w)(d) && !wetOf(w)(d));
      return `${DAYS[t]}下了雨，地上却是干的（比如雨很小，一会儿就干了），原话不成立；可地上湿的日子都下过雨，较真的说法成立。原话要两边正好对上，较真只说了一半。`;
    },
    // 没抓到时多说一句引导（见第 15 关）。2026-12-19 的试玩里，有人摆的是“地上湿、没下雨”：这正是较真说到的那一半，两句一起不成立
    nudge: (w, it, at) => (at ? '三天都对得上，所以两句话都成立。摆一天对不上的试试。' : '地上湿却没下雨，较真的说法也不认（它说了“地上湿的日子，都下过雨”）。试试它没说到的那一半。'),
    hints: ['“正好就是”，要两边完全对上。较真只说了哪一半？', '摆一天：下了雨，地上却是干的。'],
  },
];

// 《较真》第三章“说服较真”（指挥关）：第 21–25 关。
//
// 玩法：较真不信一句话。玩家从积木区挑理由卡放进证明框（最多三条，不分先后，不用填满），
// 较真照着理由写证明，交给 Lean 检查。结果有四种：
//   1. 有一条理由不对：和场景里说的矛盾。较真指出框里第一条有问题的理由，说明为什么；
//   2. 有一条理由不一定：场景里没说，可能成立也可能不成立。较真摆出一种和场景说的都对得上、这条却不成立的情况；
//   3. 理由都对，但不够：较真摆出一种情况，这些理由在那里全都成立，结论却不成立；
//   4. 理由够了：较真认输，Lean 检查通过它照着理由写的证明。
// “场景说了什么”（Known）：第 21 关是一种确定的真实情况（real：今年的日历、礼堂 367 人）；
// 后四关是场景里交代过的几件事，也就是那几张“对”的理由卡（known.cards），别的事场景没说，可以是任何样子。
// 每张卡对不对、每种挑法够不够，都由 build/gen-ch3.mjs 写成 Lean 定理（lean/Ch3.lean），编译通过才算数；
// 网页只查表、画图、写解释（解释和表在构建时逐条核对，见 checkLevel）。
//
// 每关的结构：
//   cards：理由卡。lean 是 Lean 里的写法（w 是一种情况），holds(w) 是网页这边的同一个意思，用来核对。
//   W：用到的几种情况（网页的样子 + lean 写法）。concl(w)：结论在这种情况下成立不成立。
//   refute：不对的卡（为什么不对，配一种情况的图）；unsure：不一定的卡（fail 是它不成立的情况，hold 是它成立的情况）；
//   counter / counters：理由不够时按顺序找第一种让所有理由都成立的情况；needs：够用的那几张。
//   lean.defs / lean.enough / lean.falseProof / lean.notConcl：这一关要写进 Lean 的定义和证明。

const CH3_TEXT = {
  tag: '说服它',
  origLabel: '你说',
  mineLabel: '你说',
  checkLabel: '说服较真',
  falseCard: {
    title: '这条不对！',
    lead: '可是实际上：',
    summary: '理由得是真的，较真才认。把这条换掉再试试。',
  },
  unsure: {
    title: '这条不一定！',
    lead: '说不定是这样：',
    summary: '谁也没说过这条，它可能成立，也可能不成立。理由得是确实知道的事，较真才认。把这条换掉再试试。',
  },
  short: {
    title: '理由还不够！',
    lead: '你看这种情况：',
    // 反例情况上面那句话：先说玩家没说的是哪件事（反例的 missing），再说“那就可能是这样”
    then: '那就可能是这样：',
    summary: '这种情况下，你给的理由全都成立，结论却不成立。所以光凭这几条理由，还说服不了较真。把没说的那件事补上再试试。',
  },
  pass: { title: '说服了！' },
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，∧ 读作“并且”，→ 读作“如果……就……”，≤ 读作“不超过”，< 读作“小于”。',
};

const TASK = '挑理由放进框里，说服较真。不用三格都填。';
const PEOPLE4 = ['小明', '小红', '小刚', '小华'];
const slots3 = () => [1, 2, 3].map((n) => ({ id: `r${n}`, hint: '理由', accepts: ['why'] }));
// 理由卡在积木区两张一行，字多的卡折成两行。| 是折行的地方：放得下就不折，放不下只在这里折，
// 免得折成“迟到的人都交了罚 / 款”这样；数字和单位之间不折开。界面用 wrap，句子和记录还用 text。
const WRAPS = {
  c1: '礼堂里有|367 个人', c2: '一年最多有|366 天', c3: '一年有|365 天', c4: '一年有|12 个月', c5: '每个月最多有|31 天', c6: '每个月都有|30 天',
  h1: '迟到的人|都交了罚款', h2: '交了罚款|就上不了光荣榜', h3: '小明|上了光荣榜', h4: '交了罚款的人|都迟到了', h5: '没迟到的人|都上了光荣榜', h6: '没上光荣榜的|都交了罚款',
  t1: '一共倒了|31 次', t2: '只有这三个人|倒过垃圾', t3: '一月有|31 天', t4: '每人倒的次数|一样多', t5: '小明|倒得最多', t6: '每个人|都倒过垃圾',
  k1: '每把钥匙|最多开一扇门', k2: '楼里|有四扇门', k3: '钥匙|只有三把', k4: '有一把钥匙|能开所有门', k5: '钥匙 A|能开 1 号门', k6: '每把钥匙|都能开一扇门',
  s1: '每次握手|都是两个人握的', s2: '每人记的都是|自己握手的次数', s3: '每两个人|最多握一次手', s4: '一共来了|四个人', s5: '每个人|都握过手', s6: '每个人握手的次数|都是双数',
};
// order 是理由卡在积木区的先后（两张一行）。要用的卡别总放在同一个位置（2026-12-22 打乱过一次）；
// 第 21 关第一张留着用不上的“一年有 12 个月”：新手指引的手示范拖的是第一张。
const blocksOf = (cards, order) => order.map((id) => {
  const text = cards.find((c) => c.id === id).text;
  if (!WRAPS[id]) return { id, group: 'why', text };
  // 原文在折行处有空格的，就在空格处折；没有的，加一个看不见的折行点；其余空格都不折开
  const [a, b] = WRAPS[id].split('|'), nb = (x) => x.replace(/ /g, '\u00A0');
  return { id, group: 'why', text, wrap: nb(a) + (text === `${a} ${b}` ? ' ' : '\u200B') + nb(b) };
});
const upTo = (n) => [...Array(n).keys()];
// 理由够了时，没用上的卡另外说一句
function extraNote(L, chosen) {
  const extra = chosen.filter((id) => !L.needs.includes(id)).map((id) => `“${L.cards.find((c) => c.id === id).text}”`);
  return extra.length ? `（${extra.join('、')}${extra.length > 1 ? '这几条' : '这条'}没用上。多说一句真话没关系。）` : '';
}
const leanBits = (a) => `bits [${a.map((x) => (x ? 'true' : 'false')).join(', ')}]`;
const leanNums = (a) => `nums [${a.join(', ')}]`;

// =====================================================================
// 第 21 关 生日
// 一种情况：礼堂里几个人，一年里每个月几天（按闰年算：2 月 29 日出生的人也在这天过生日）。
// 结论“一定有两人同一天生日”说的是：不管生日怎么排，都有两人撞上。
// =====================================================================
const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
const REAL_LENS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const yearOf = (s) => s.lens.reduce((a, b) => a + b, 0);

const BIRTHDAY_W = {
  real: { people: 367, lens: REAL_LENS, lean: '⟨367, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩' },
  w372: { people: 367, lens: Array(12).fill(31), lean: '⟨367, List.replicate 12 31⟩' },
  w366: { people: 366, lens: REAL_LENS, lean: '⟨366, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]⟩' },
};

const BIRTHDAY_CARDS = [
  { id: 'c1', text: '礼堂里有 367 个人', lean: 'w.people = 367', holds: (s) => s.people === 367 },
  { id: 'c2', text: '一年最多有 366 天', lean: 'yearLen w ≤ 366', holds: (s) => yearOf(s) <= 366 },
  { id: 'c3', text: '一年有 365 天', lean: 'yearLen w = 365', holds: (s) => yearOf(s) === 365 },
  { id: 'c4', text: '一年有 12 个月', lean: 'w.lens.length = 12', holds: (s) => s.lens.length === 12 },
  { id: 'c5', text: '每个月最多有 31 天', lean: '∀ d ∈ w.lens, d ≤ 31', holds: (s) => s.lens.every((d) => d <= 31) },
  { id: 'c6', text: '每个月都有 30 天', lean: '∀ d ∈ w.lens, d = 30', holds: (s) => s.lens.every((d) => d === 30) },
];

// 板子上画的东西：十二个月各几天、一年几天、礼堂几个人；hl 是要标红的
function birthdayFacts(name, mark = {}) {
  const s = BIRTHDAY_W[name];
  const leap = name !== 'w372';
  return {
    cal: {
      months: s.lens.map((d, m) => ({ name: MONTH_NAMES[m], days: d, hl: !!(mark.months && mark.months(d, m)) })),
      yearText: `${leap ? '闰年' : '一年'} ${yearOf(s)} 天`, hlYear: !!mark.year,
      peopleText: `礼堂 ${s.people} 人`, hlPeople: !!mark.people, showPeople: mark.showPeople !== false,
    },
  };
}

const BIRTHDAY = {
  id: 'L21', mode: 'build', cmd: true, chapter: 3, name: '生日', view: 'cal', text: CH3_TEXT,
  scene: '开学典礼，礼堂里坐满了人。签到表上一共签了 367 个名字。',
  original: '礼堂里一定有两人同一天生日。',
  conclusion: '礼堂里一定有两人同一天生日',
  conclusionShort: '一定有两人同一天生日', // 框里“所以……”那一行，短一点免得折行
  aiSays: '我不信。凭什么一定有？',
  task: TASK,
  groupNames: { why: '' }, // 积木区不写组名
  blocks: blocksOf(BIRTHDAY_CARDS, ['c4', 'c6', 'c1', 'c5', 'c3', 'c2']),
  slots: slots3(),
  hints: [
    '较真很较真：大家常说的话，不一定每一年都对。',
    '想一想：要是一年的天数比礼堂里的人还多，还能保证有两个人撞上同一天吗？',
    '要说清两件事：礼堂里有几个人，一年最多有几天。',
  ],
  countNote: '生日的排法有 366 的 367 次方种',
  cards: BIRTHDAY_CARDS,
  W: BIRTHDAY_W,
  known: { world: 'real' },
  // 不管生日怎么排都有两人撞上 ⟺ 人比天数多（人不比天数多时，一人一天就谁也不撞）
  concl: (s) => yearOf(s) < s.people,
  refute: {
    c3: { why: '闰年有 366 天。', sit: '闰年的二月有 29 天，这一年就有 366 天。2 月 29 日出生的人，也在这一天过生日。',
      facts: () => birthdayFacts('real', { months: (d, m) => m === 1, year: true, showPeople: false }) },
    c6: { why: '1 月有 31 天，2 月只有 28 或 29 天。', sit: '一年里只有 4 月、6 月、9 月、11 月是 30 天；别的月份都是 31 天，只有二月是 28 天，闰年 29 天。',
      facts: () => birthdayFacts('real', { months: (d) => d !== 30, showPeople: false }) },
  },
  unsure: {},
  counter: ['w372', 'w366'],
  counters: {
    w372: {
      miss: 'c2', missing: '你没说一年最多有几天',
      sit: '要是每个月都有 31 天，一年就有 372 天。367 个人一人占一天，还空着 5 天，谁也不和谁同一天过生日。',
      why: { c1: '这里正好 367 个人。', c4: '这里一年也是 12 个月。', c5: '这里每个月都是 31 天，没超过。' },
      whyNot: '367 个人可以各占一天，谁也不撞。',
      facts: () => birthdayFacts('w372', { year: true }),
    },
    w366: {
      miss: 'c1', missing: '你没说礼堂里有几个人',
      sit: '要是礼堂里只有 366 个人：一年 366 天（算上 2 月 29 日），一人占一天正好排满，谁也不和谁同一天过生日。',
      why: { c2: '这里一年 366 天，没超过。', c4: '这里一年也是 12 个月。', c5: '这里最长的月份是 31 天，没超过。' },
      whyNot: '366 个人可以各占一天，谁也不撞。',
      facts: () => birthdayFacts('w366', { people: true }),
    },
  },
  needs: ['c1', 'c2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：一年最多 366 天，礼堂里却有 367 个人。就算前 366 个人的生日各不相同，把 366 天全占满了，'
      + '第 367 个人的生日也只能落在其中某一天，和那天的人撞上。这就是抽屉原理。'
      + `${this.countNote}，一种一种试是试不完的；Lean 检查的是这份证明本身：不管生日怎么排，都一定有两个人同一天过生日。`
      + extraNote(this, chosen);
  },
  quip: '好吧，人比日子多，总有两个人挤在同一天。我服了。',
  // 过关后给玩家看的 Lean 证明：原样写进 lean/Ch3.lean 一起编译，下面的 enough 就是用它证的
  leanShow: [
    '-- 礼堂里 367 个人，编成 0 到 366 号',
    '-- b i：i 号的生日是一年里的第几天（从 0 数）',
    '-- h：一年最多 366 天，每人的生日都在里面',
    'theorem birthday (b : Nat → Nat)',
    '    (h : ∀ i, i ≤ 366 → b i < 366) :',
    '    ∃ i j, i < j ∧ j ≤ 366 ∧ b i = b j :=',
    '  php 366 b h  -- 抽屉原理',
  ].join('\n'),
  leanNote: 'php 是抽屉原理：n + 1 个人的生日都在 n 天里，就一定有两人同一天。Lean 用归纳法证明了它对任何 n 都成立，上面这份证明直接套用 n = 366。',
  lean: {
    defs: `/-- 一种情况：礼堂里几个人（people），一年里每个月几天（lens，按闰年算）。 -/
structure W where
  people : Nat
  lens : List Nat

/-- 一年一共几天 -/
def yearLen (s : W) : Nat := s.lens.foldl (· + ·) 0
/-- 生日排法 b 说得通：每个人（0 到 people - 1 号）的生日都是一年里的某一天 -/
def Fits (s : W) (b : Nat → Nat) : Prop := ∀ i, i < s.people → b i < yearLen s
/-- 有两个人是同一天过生日 -/
def SameDay (s : W) (b : Nat → Nat) : Prop := ∃ i j, i < j ∧ j < s.people ∧ b i = b j
/-- 结论：不管生日怎么排，都一定有两人同一天生日 -/
def Concl (s : W) : Prop := ∀ b, Fits s b → SameDay s b
`,
    // 两种反例情况：一人一天（b = id）说得通，却没人同一天
    extra: () => ['w372', 'w366'].map((w) => {
      const st = BIRTHDAY_W[w];
      return `theorem ${w}_fits : Fits ${w} id := by
  intro i hi
  have hp : ${w}.people = ${st.people} := rfl
  have hy : yearLen ${w} = ${yearOf(st)} := by decide
  show i < yearLen ${w}
  omega
theorem ${w}_none : ¬ SameDay ${w} id := by
  rintro ⟨i, j, hij, _, he⟩
  simp only [id] at he
  omega
`;
    }).join(''),
    enough: `theorem enough (s : W) (h_c1 : c1 s) (h_c2 : c2 s) : Concl s := by
  intro b fits
  have hp : s.people = 367 := h_c1
  have hy : yearLen s ≤ 366 := h_c2
  obtain ⟨i, j, hij, hj, he⟩ := birthday b (fun i hi => by
    have := fits i (by omega)
    omega)
  exact ⟨i, j, hij, by omega, he⟩
`,
    notConcl: (w) => `(fun hc => ${w}_none (hc id ${w}_fits))`,
  },
};

// =====================================================================
// 第 22 关 光荣榜
// 一种情况：小明、小红、小刚三个人，每人这周迟到没有（late）、交没交罚款（paid）、上没上光荣榜（honor）。
// =====================================================================
const hw = (rows) => ({ late: rows.map((r) => r[0]), paid: rows.map((r) => r[1]), honor: rows.map((r) => r[2]) });
const HONOR_W = {
  // 场景说的都对得上（Known）的几种
  kRed: hw([[0, 0, 1], [0, 1, 0], [0, 0, 0]]), // 小红没迟到却交了罚款
  kAll: hw([[0, 0, 1], [0, 0, 1], [0, 0, 1]]), // 谁都没迟到，都上了榜
  kGang: hw([[0, 0, 1], [0, 0, 1], [0, 0, 0]]), // 小刚没迟到，也没上榜
  kHong: hw([[0, 0, 1], [0, 0, 0], [1, 1, 0]]), // 小红没迟到没交罚款，也没上榜
  kLate2: hw([[0, 0, 1], [1, 1, 0], [1, 1, 0]]), // 小红、小刚迟到了，交了罚款，没上榜
  // 理由不够时的情况：小明都迟到了
  noC: hw([[1, 1, 0], [0, 0, 1], [0, 0, 1]]),
  noB: hw([[1, 1, 1], [0, 0, 1], [0, 0, 1]]),
  noA: hw([[1, 0, 1], [0, 1, 0], [0, 0, 1]]),
};
for (const w of Object.values(HONOR_W)) w.lean = `⟨${leanBits(w.late)}, ${leanBits(w.paid)}, ${leanBits(w.honor)}⟩`;
const all3 = (f) => upTo(3).every(f);
const HONOR_CARDS = [
  { id: 'h1', text: '迟到的人都交了罚款', lean: '∀ x, x < 3 → w.late x = true → w.paid x = true', holds: (w) => all3((x) => !w.late[x] || w.paid[x]) },
  { id: 'h2', text: '交了罚款就上不了光荣榜', lean: '∀ x, x < 3 → w.paid x = true → ¬ w.honor x = true', holds: (w) => all3((x) => !w.paid[x] || !w.honor[x]) },
  { id: 'h3', text: '小明上了光荣榜', lean: 'w.honor 0 = true', holds: (w) => !!w.honor[0] },
  { id: 'h4', text: '交了罚款的人都迟到了', lean: '∀ x, x < 3 → w.paid x = true → w.late x = true', holds: (w) => all3((x) => !w.paid[x] || w.late[x]) },
  { id: 'h5', text: '没迟到的人都上了光荣榜', lean: '∀ x, x < 3 → ¬ w.late x = true → w.honor x = true', holds: (w) => all3((x) => w.late[x] || w.honor[x]) },
  { id: 'h6', text: '没上光荣榜的都交了罚款', lean: '∀ x, x < 3 → ¬ w.honor x = true → w.paid x = true', holds: (w) => all3((x) => w.honor[x] || w.paid[x]) },
];
const honorFacts = (name, hl) => ({ honor: { people: upTo(3).map((x) => ({ late: !!HONOR_W[name].late[x], paid: !!HONOR_W[name].paid[x], honor: !!HONOR_W[name].honor[x] })), hl } });

const HONOR = {
  id: 'L22', mode: 'build', cmd: true, chapter: 3, name: '光荣榜', view: 'honor', text: CH3_TEXT,
  scene: '班规：迟到要交罚款；交了罚款，这周就上不了光荣榜。周五的光荣榜上有小明。',
  original: '小明这周一定没迟到。',
  conclusion: '小明这周一定没迟到',
  conclusionShort: '小明这周没迟到',
  aiSays: '我不信。你又没看见他几点到的。',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(HONOR_CARDS, ['h3', 'h4', 'h6', 'h1', 'h2', 'h5']),
  slots: slots3(),
  hints: [
    '从“小明上了光荣榜”往回想。',
    '要是小明迟到了，按班规会怎么样？一步一步往下推。',
    '要三条：迟到就得交罚款，交了罚款就上不了光荣榜，小明上了光荣榜。',
  ],
  cards: HONOR_CARDS,
  W: HONOR_W,
  known: { cards: ['h1', 'h2', 'h3'] },
  concl: (w) => !w.late[0],
  refute: {},
  unsure: {
    h4: { fail: 'kRed', hold: 'kAll', why: '小红交了罚款，可她没迟到。',
      sit: '班规只说迟到要交罚款，没说别的事不罚。说不定小红是忘了值日被罚的款，她这周一次也没迟到。', facts: () => honorFacts('kRed', [1]) },
    h5: { fail: 'kGang', hold: 'kAll', why: '小刚没迟到，可他没上光荣榜。',
      sit: '光荣榜不一定把没迟到的人都写上。说不定小刚天天准时，这周也没上榜。', facts: () => honorFacts('kGang', [2]) },
    h6: { fail: 'kHong', hold: 'kLate2', why: '小红没上光荣榜，可她没交罚款。',
      sit: '班规只说交了罚款就上不了榜，没说没上榜的都交了罚款。说不定小红没迟到，也没交罚款，只是没上榜。', facts: () => honorFacts('kHong', [1]) },
  },
  counter: ['noC', 'noB', 'noA'],
  counters: {
    noC: { miss: 'h3', missing: '你没说小明上没上光荣榜',
      sit: '要是光荣榜上没有小明：他迟到了，交了罚款，没上榜。班规一条也没破，可小明迟到了。',
      why: { h1: '迟到的小明交了罚款。', h2: '交了罚款的小明没上光荣榜。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noC', [0]) },
    noB: { miss: 'h2', missing: '你没说交了罚款能不能上榜',
      sit: '要是交了罚款也能上光荣榜：小明迟到了，交了罚款，照样上了榜。',
      why: { h1: '迟到的小明交了罚款。', h3: '光荣榜上有小明。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noB', [0]) },
    noA: { miss: 'h1', missing: '你没说迟到了要不要交罚款',
      sit: '要是迟到了不用交罚款：小明迟到了，没交罚款，照样上了榜。',
      why: { h2: '交了罚款的小红没上光荣榜。', h3: '光荣榜上有小明。' }, whyNot: '小明迟到了。', facts: () => honorFacts('noA', [0]) },
  },
  needs: ['h1', 'h2', 'h3'],
  proofText(chosen) {
    return '较真照你的理由写了证明：要是小明迟到了，按班规他就得交罚款；交了罚款，这周就上不了光荣榜。可光荣榜上明明有小明，所以他不可能迟到。'
      + '这份证明不用知道班里有多少人、别人迟没迟到，对任何一个班都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，迟到就上不了榜，他上了榜，那就是没迟到。我服了。',
  leanShow: [
    '-- Late、Paid、Honor：迟到了、交了罚款、上了榜',
    '-- h1：迟到的人都交了罚款',
    '-- h2：交了罚款就上不了光荣榜',
    '-- h3：小明（xm）上了光荣榜',
    'theorem honor {P : Type}',
    '    (Late Paid Honor : P → Prop)',
    '    (xm : P)',
    '    (h1 : ∀ x, Late x → Paid x)',
    '    (h2 : ∀ x, Paid x → ¬ Honor x)',
    '    (h3 : Honor xm) : ¬ Late xm :=',
    '  fun hl => h2 xm (h1 xm hl) h3',
  ].join('\n'),
  leanNote: '证明只有最后一行：假设小明迟到了（hl），由 h1 他交了罚款，再由 h2 他就上不了榜，和 h3 矛盾。P 可以是任何一群人，所以不用一个一个去查。',
  leanLegend: '∀ 读作“每一个”，→ 读作“如果……就……”，¬ 读作“不”。',
  lean: {
    defs: `/-- 一种情况：0、1、2 号是小明、小红、小刚；每人这周迟到没有、交没交罚款、上没上光荣榜 -/
structure W where
  late : Nat → Bool
  paid : Nat → Bool
  honor : Nat → Bool

def bits (l : List Bool) (i : Nat) : Bool := l.getD i false
/-- 结论：小明这周没迟到 -/
abbrev Concl (w : W) : Prop := ¬ w.late 0 = true
`,
    enough: `theorem enough (w : W) (h_h1 : h1 w) (h_h2 : h2 w) (h_h3 : h3 w) : Concl w := fun hl =>
  honor (fun x => x < 3 ∧ w.late x = true) (fun x => x < 3 ∧ w.paid x = true) (fun x => w.honor x = true) 0
    (fun x ⟨hx, h⟩ => ⟨hx, h_h1 x hx h⟩) (fun x ⟨hx, h⟩ => h_h2 x hx h) h_h3 ⟨by decide, hl⟩
`,
  },
};

// =====================================================================
// 第 23 关 倒垃圾
// 一种情况：几个人倒过垃圾（people），每人倒了几次（count），这个月几天（days）。
// =====================================================================
const TRASH_W = {
  kA: { people: 3, count: [11, 10, 10], days: 31 },
  kB: { people: 3, count: [10, 11, 10], days: 31 },
  kC: { people: 3, count: [16, 15, 0], days: 31 },
  w4: { people: 4, count: [8, 8, 8, 7], days: 31 },
  w30: { people: 3, count: [10, 10, 10], days: 31 },
};
for (const w of Object.values(TRASH_W)) w.lean = `⟨${w.people}, ${leanNums(w.count)}, ${w.days}⟩`;
const totalOf = (w) => w.count.slice(0, w.people).reduce((a, b) => a + b, 0);
const everyone = (w, f) => upTo(w.people).every((i) => f(w.count[i] ?? 0, i));
const TRASH_CARDS = [
  { id: 't1', text: '一共倒了 31 次', lean: 'total w.count w.people = 31', holds: (w) => totalOf(w) === 31 },
  { id: 't2', text: '只有这三个人倒过垃圾', lean: 'w.people = 3', holds: (w) => w.people === 3 },
  { id: 't3', text: '一月有 31 天', lean: 'w.days = 31', holds: (w) => w.days === 31 },
  { id: 't4', text: '每人倒的次数一样多', lean: '∀ i, i < w.people → w.count i = w.count 0', holds: (w) => everyone(w, (n) => n === w.count[0]) },
  { id: 't5', text: '小明倒得最多', lean: '∀ i, i < w.people → w.count i ≤ w.count 0', holds: (w) => everyone(w, (n) => n <= w.count[0]) },
  { id: 't6', text: '每个人都倒过垃圾', lean: '∀ i, i < w.people → 1 ≤ w.count i', holds: (w) => everyone(w, (n) => n >= 1) },
];
const trashFacts = (name, hl, hlSum = false) => {
  const w = TRASH_W[name];
  return { count: { names: PEOPLE4.slice(0, w.people), counts: w.count.slice(0, w.people), hl, sum: [{ text: `一共 ${totalOf(w)} 次`, hl: hlSum }] } };
};

const TRASH = {
  id: 'L23', mode: 'build', cmd: true, chapter: 3, name: '倒垃圾', view: 'count', text: CH3_TEXT,
  scene: '一月份，宿舍的垃圾一共倒了 31 次，都是小明、小红、小刚倒的。',
  original: '一定有人倒了至少 11 次垃圾。',
  conclusion: '一定有人倒了至少 11 次垃圾',
  conclusionShort: '有人倒了至少 11 次',
  aiSays: '我不信。每人倒十次，不也差不多吗？',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(TRASH_CARDS, ['t5', 't3', 't6', 't1', 't2', 't4']),
  slots: slots3(),
  hints: [
    '要是三个人都不到 11 次，一共最多能倒几次？',
    '每人最多 10 次，三个人最多 30 次，可一共倒了 31 次。',
    '要说清两件事：一共倒了几次，是几个人倒的。',
  ],
  cards: TRASH_CARDS,
  W: TRASH_W,
  known: { cards: ['t1', 't2', 't3'] },
  concl: (w) => upTo(w.people).some((i) => (w.count[i] ?? 0) >= 11),
  refute: {
    t4: { world: 'kA', lead: '可是分不平：', why: '31 次分给三个人，分不成一样多。',
      sit: '每人 10 次一共才 30 次，每人 11 次就是 33 次了。多出来的那 1 次总得有人倒，次数就不一样了。', facts: () => trashFacts('kA', [0]) },
  },
  unsure: {
    t5: { fail: 'kB', hold: 'kA', why: '这里小红比小明多倒了 1 次。',
      sit: '说不定是小红倒得最多：小明 10 次，小红 11 次，小刚 10 次，加起来也是 31 次。', facts: () => trashFacts('kB', [1]) },
    t6: { fail: 'kC', hold: 'kA', why: '这里小刚一次都没倒。',
      sit: '说不定小刚一次都没倒：小明倒了 16 次，小红倒了 15 次，加起来也是 31 次。', facts: () => trashFacts('kC', [2]) },
  },
  counter: ['w4', 'w30'],
  counters: {
    w4: { miss: 't2', missing: '你没说是几个人倒的',
      sit: '要是还有第四个人帮忙：小华也倒了 7 次，四个人一共倒了 31 次，可谁都不到 11 次。',
      why: { t1: '这里一共也是 31 次。', t3: '这里也是一月，31 天。' }, whyNot: '倒得最多的人也只倒了 8 次。', facts: () => trashFacts('w4', [3]) },
    w30: { miss: 't1', missing: '你没说一共倒了几次',
      sit: '要是这个月只倒了 30 次：三个人各倒 10 次，谁都不到 11 次。一月有 31 天，可不一定天天都倒垃圾。',
      why: { t2: '这里也只有他们三个倒。', t3: '这里也是一月，31 天。' }, whyNot: '三个人都只倒了 10 次。', facts: () => trashFacts('w30', [], true) },
  },
  needs: ['t1', 't2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：要是三个人都不到 11 次，每人最多 10 次，三个人加起来最多 30 次。可一共倒了 31 次，比 30 多，所以一定有人倒了至少 11 次。'
      + '不管这 31 次怎么分，这份证明都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，每人十次才三十次，多出来的那次总得有人倒。我服了。',
  leanShow: [
    '-- n i：i 号倒了几次（0、1、2 号是三个人）',
    '-- total n 3：三个人一共倒了几次',
    'theorem trash (n : Nat → Nat)',
    '    (h : total n 3 = 31) :',
    '    ∃ i, i < 3 ∧ 11 ≤ n i := by',
    '  -- 把 total 展开：n 0 + n 1 + n 2 = 31',
    '  simp only [total] at h',
    '  by_cases h0 : 11 ≤ n 0',
    '  · exact ⟨0, by omega, h0⟩',
    '  by_cases h1 : 11 ≤ n 1',
    '  · exact ⟨1, by omega, h1⟩',
    '  exact ⟨2, by omega, by omega⟩',
  ].join('\n'),
  leanNote: '分三种情况：小明到了 11 次，就是他；小红到了，就是她；两人都不到，每人最多 10 次，小刚就至少 31 − 10 − 10 = 11 次。omega 负责算术。',
  leanLegend: '∃ 读作“有一个”，∧ 读作“并且”，≤ 读作“不超过”，< 读作“小于”。',
  lean: {
    defs: `/-- 一种情况：几个人倒过垃圾（0 到 people - 1 号），每人倒了几次，这个月几天 -/
structure W where
  people : Nat
  count : Nat → Nat
  days : Nat

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0
/-- total n k：0 到 k - 1 号一共倒了几次 -/
def total (n : Nat → Nat) : Nat → Nat
  | 0 => 0
  | k + 1 => total n k + n k
/-- 结论：有人倒了至少 11 次 -/
abbrev Concl (w : W) : Prop := ∃ i, i < w.people ∧ 11 ≤ w.count i
`,
    enough: `theorem enough (w : W) (h_t1 : t1 w) (h_t2 : t2 w) : Concl w := by
  have hb : w.people = 3 := h_t2
  have ha : total w.count w.people = 31 := h_t1
  rw [hb] at ha
  obtain ⟨i, hi, h⟩ := trash w.count ha
  exact ⟨i, by omega, h⟩
`,
    falseProof: {
      t4: `by
  intro w ⟨h31, h3, _⟩ e
  have hb : w.people = 3 := h3
  have ha : total w.count w.people = 31 := h31
  rw [hb] at ha
  have e1 := e 1 (by omega)
  have e2 := e 2 (by omega)
  simp only [total] at ha
  omega`,
    },
  },
};

// =====================================================================
// 第 24 关 钥匙和门
// 一种情况：几把钥匙（keys）、几扇门（doors），opens k d：k 号钥匙能不能开 d 号门。
// =====================================================================
const grid = (keys, doors, pairs) => upTo(keys).map((k) => upTo(doors).map((d) => pairs.some(([a, b]) => a === k && b === d)));
const KEYS_W = {
  kDiag: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [1, 1], [2, 2]]) },
  kShift: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 1], [1, 2], [2, 3]]) },
  kNoC: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [1, 1]]) },
  kd4: { keys: 4, doors: 4, opens: grid(4, 4, [[0, 0], [1, 1], [2, 2], [3, 3]]) },
  kd3: { keys: 3, doors: 3, opens: grid(3, 3, [[0, 0], [1, 1], [2, 2]]) },
  kdA: { keys: 3, doors: 4, opens: grid(3, 4, [[0, 0], [0, 1], [0, 2], [0, 3]]) },
};
for (const w of Object.values(KEYS_W)) w.lean = `⟨${w.keys}, ${w.doors}, grid [${w.opens.map((r) => `[${r.map(String).join(', ')}]`).join(', ')}]⟩`;
const opensOf = (w, k, d) => !!(w.opens[k] && w.opens[k][d]);
const KEYS_CARDS = [
  { id: 'k1', text: '每把钥匙最多开一扇门', lean: '∀ k, k < w.keys → ∀ d₁, d₁ < w.doors → ∀ d₂, d₂ < w.doors → w.opens k d₁ = true → w.opens k d₂ = true → d₁ = d₂',
    holds: (w) => upTo(w.keys).every((k) => upTo(w.doors).filter((d) => opensOf(w, k, d)).length <= 1) },
  { id: 'k2', text: '楼里有四扇门', lean: 'w.doors = 4', holds: (w) => w.doors === 4 },
  { id: 'k3', text: '钥匙只有三把', lean: 'w.keys = 3', holds: (w) => w.keys === 3 },
  { id: 'k4', text: '有一把钥匙能开所有门', lean: '∃ k, k < w.keys ∧ ∀ d, d < w.doors → w.opens k d = true',
    holds: (w) => upTo(w.keys).some((k) => upTo(w.doors).every((d) => opensOf(w, k, d))) },
  { id: 'k5', text: '钥匙 A 能开 1 号门', lean: 'w.opens 0 0 = true', holds: (w) => opensOf(w, 0, 0) },
  { id: 'k6', text: '每把钥匙都能开一扇门', lean: '∀ k, k < w.keys → ∃ d, d < w.doors ∧ w.opens k d = true',
    holds: (w) => upTo(w.keys).every((k) => upTo(w.doors).some((d) => opensOf(w, k, d))) },
];
const keysFacts = (name, mark = {}) => {
  const w = KEYS_W[name];
  return { kd: { keys: w.keys, doors: w.doors, opens: w.opens.map((r) => [...r]), hlKeys: mark.keys || [], hlDoors: mark.doors || [], hlCells: mark.cells || [] } };
};

const KEYDOORS = {
  id: 'L24', mode: 'build', cmd: true, chapter: 3, name: '钥匙和门', view: 'kd', text: CH3_TEXT,
  scene: '楼里有四扇门，管理员只有 A、B、C 三把钥匙。这种锁很特别：每把钥匙最多只能开一扇门。',
  original: '至少有一扇门，三把钥匙都打不开。',
  conclusion: '至少有一扇门，三把钥匙都打不开',
  conclusionShort: '有一扇门谁也打不开',
  aiSays: '我不信。说不定哪扇门都有钥匙能开。',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(KEYS_CARDS, ['k1', 'k4', 'k3', 'k5', 'k6', 'k2']),
  slots: slots3(),
  hints: [
    '三把钥匙，每把最多开一扇门，最多能开几扇？',
    '三把钥匙最多开三扇门，可楼里有四扇门。',
    '要说清三件事：钥匙有几把，门有几扇，每把钥匙能开几扇。',
  ],
  cards: KEYS_CARDS,
  W: KEYS_W,
  known: { cards: ['k1', 'k2', 'k3'] },
  concl: (w) => upTo(w.doors).some((d) => upTo(w.keys).every((k) => !opensOf(w, k, d))),
  refute: {
    k4: { world: 'kDiag', lead: '可是做不到：', why: '每把钥匙最多开一扇门，开不了四扇。',
      sit: '这种锁一把钥匙最多开一扇门，能开所有门的万能钥匙，这里没有。比如可能是这样：钥匙 A 只开 1 号门。', facts: () => keysFacts('kDiag', { keys: [0] }) },
  },
  unsure: {
    k5: { fail: 'kShift', hold: 'kDiag', why: '这里钥匙 A 开的是 2 号门。',
      sit: '说不定钥匙 A 开的是 2 号门，1 号门哪把钥匙都打不开。', facts: () => keysFacts('kShift', { keys: [0], doors: [0], cells: [[0, 0]] }) },
    k6: { fail: 'kNoC', hold: 'kDiag', why: '这里钥匙 C 一扇门都开不了。',
      sit: '说不定钥匙 C 哪扇门都开不了，比如它其实是别的楼的钥匙。', facts: () => keysFacts('kNoC', { keys: [2] }) },
  },
  counter: ['kd4', 'kd3', 'kdA'],
  counters: {
    kd4: { miss: 'k3', missing: '你没说钥匙有几把',
      sit: '要是还有第四把钥匙 D：四把钥匙各开一扇门，四扇门都能打开。',
      why: { k1: '这里每把钥匙也只开一扇门。', k2: '这里也是四扇门。' }, whyNot: '四扇门都有钥匙能开。', facts: () => keysFacts('kd4', { keys: [3] }) },
    kd3: { miss: 'k2', missing: '你没说楼里有几扇门',
      sit: '要是楼里只有三扇门：三把钥匙各开一扇，三扇门都能打开。',
      why: { k1: '这里每把钥匙也只开一扇门。', k3: '这里也只有三把钥匙。' }, whyNot: '三扇门都有钥匙能开。', facts: () => keysFacts('kd3', {}) },
    kdA: { miss: 'k1', missing: '你没说一把钥匙能开几扇门',
      sit: '要是一把钥匙能开好几扇门：钥匙 A 一把就把四扇门全打开了。',
      why: { k2: '这里也是四扇门。', k3: '这里也只有三把钥匙。' }, whyNot: '四扇门钥匙 A 都能开。', facts: () => keysFacts('kdA', { keys: [0] }) },
  },
  needs: ['k1', 'k2', 'k3'],
  proofText(chosen) {
    return '较真照你的理由写了证明：三把钥匙，每把最多开一扇门，加起来最多开三扇门。楼里却有四扇门，所以至少有一扇门，三把钥匙都打不开。'
      + '这又是抽屉原理：要是四扇门都有钥匙能开，就有两扇门得靠同一把钥匙，可一把钥匙最多开一扇门。Lean 检查的就是这份证明。' + extraNote(this, chosen);
  },
  quip: '好吧，三把钥匙顶多开三扇门，第四扇只能干瞪眼。我服了。',
  leanShow: [
    '-- 钥匙 0、1、2 号，门 0 到 3 号',
    '-- opens k d：k 号钥匙能开 d 号门吗',
    '-- one：每把钥匙最多开一扇门',
    'theorem keys34',
    '    (opens : Nat → Nat → Bool)',
    '    (one : ∀ k < 3, ∀ d₁ < 4, ∀ d₂ < 4,',
    '      opens k d₁ → opens k d₂ →',
    '      d₁ = d₂) :',
    '    ∃ d < 4, ∀ k < 3,',
    '      opens k d = false :=',
    '  locked 3 4 opens (by decide) one',
  ].join('\n'),
  leanNote: 'locked 是 Lean 证明过的一般道理：钥匙比门少（3 < 4，by decide 算出来），每把钥匙又最多开一扇门，就一定有门打不开。它的证明用的是生日那关的抽屉原理 php：要是每扇门都有钥匙能开，就有两扇门挑到同一把钥匙。',
  leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，→ 读作“如果……就……”，< 读作“小于”。',
  lean: {
    defs: `/-- 一种情况：几把钥匙（0 到 keys - 1 号）、几扇门（0 到 doors - 1 号），opens k d：k 号钥匙能不能开 d 号门 -/
structure W where
  keys : Nat
  doors : Nat
  opens : Nat → Nat → Bool

def grid (rows : List (List Bool)) (k d : Nat) : Bool := (rows.getD k []).getD d false
/-- 结论：有一扇门，哪把钥匙都打不开 -/
abbrev Concl (w : W) : Prop := ∃ d, d < w.doors ∧ ∀ k, k < w.keys → w.opens k d = false

/-- 钥匙比门少，每把钥匙最多开一扇门，就一定有一扇门哪把钥匙都打不开（对任何几把钥匙、几扇门都成立）。 -/
theorem locked (keys doors : Nat) (opens : Nat → Nat → Bool) (hlt : keys < doors)
    (one : ∀ k, k < keys → ∀ d₁, d₁ < doors → ∀ d₂, d₂ < doors → opens k d₁ = true → opens k d₂ = true → d₁ = d₂) :
    ∃ d, d < doors ∧ ∀ k, k < keys → opens k d = false := by
  apply Classical.byContradiction
  intro hno
  -- 反过来假设每扇门都有钥匙能开
  have hall : ∀ d, d < doors → ∃ k, k < keys ∧ opens k d = true := by
    intro d hd
    apply Classical.byContradiction
    intro hk
    apply hno
    refine ⟨d, hd, fun k hk' => ?_⟩
    cases h : opens k d
    · rfl
    · exact absurd ⟨k, hk', h⟩ hk
  -- 每扇门挑一把能开它的钥匙：f d 是那把钥匙的号
  let f := fun d => if hd : d < doors then Classical.choose (hall d hd) else 0
  have spec : ∀ d (hd : d < doors), f d < keys ∧ opens (f d) d = true := by
    intro d hd
    have := Classical.choose_spec (hall d hd)
    simp only [f, hd, dite_true]
    exact this
  -- 前 keys + 1 扇门落在 keys 把钥匙上：有两扇门挑到了同一把钥匙（抽屉原理）
  obtain ⟨i, j, hij, hj, he⟩ := php keys f (fun i hi => (spec i (by omega)).1)
  have si := spec i (by omega)
  have sj := spec j (by omega)
  rw [he] at si
  -- 这把钥匙开了两扇不同的门，和“最多开一扇”矛盾
  have := one (f j) sj.1 i (by omega) j (by omega) si.2 sj.2
  omega
`,
    enough: `theorem enough (w : W) (h_k1 : k1 w) (h_k2 : k2 w) (h_k3 : k3 w) : Concl w := by
  have hd : w.doors = 4 := h_k2
  have hk : w.keys = 3 := h_k3
  obtain ⟨d, hd', h⟩ := keys34 w.opens (fun k hk' d₁ h₁ d₂ h₂ => h_k1 k (by omega) d₁ (by omega) d₂ (by omega))
  exact ⟨d, by omega, fun k hk' => h k (by omega)⟩
`,
    falseProof: {
      k4: `by
  rintro w ⟨one, hd, _⟩ ⟨k, hk, h⟩
  have hb : w.doors = 4 := hd
  have := one k hk 0 (by omega) 1 (by omega) (h 0 (by omega)) (h 1 (by omega))
  omega`,
    },
  },
};

// =====================================================================
// 第 25 关 握手
// 一种情况：几个人（people），每一次握手是哪几个人（events），每人记下的次数（wrote）。
// =====================================================================
const SHAKE_W = {
  kPair: { people: 4, events: [[0, 1]], wrote: [1, 1, 0, 0] },
  kTwo: { people: 4, events: [[0, 1], [2, 3]], wrote: [1, 1, 1, 1] },
  kPath: { people: 4, events: [[0, 1], [1, 2]], wrote: [1, 2, 1, 0] },
  kRing: { people: 4, events: [[0, 1], [1, 2], [2, 3], [3, 0]], wrote: [2, 2, 2, 2] },
  tri: { people: 4, events: [[0, 1, 2]], wrote: [1, 1, 1, 0] },
  miss: { people: 4, events: [[0, 1], [1, 2]], wrote: [1, 2, 2, 0] },
};
for (const w of Object.values(SHAKE_W)) w.lean = `⟨${w.people}, [${w.events.map((g) => `[${g.join(', ')}]`).join(', ')}], ${leanNums(w.wrote)}⟩`;
const degOf = (w, i) => w.events.filter((g) => g.includes(i)).length;
const wroteOf = (w, i) => w.wrote[i] ?? 0;
const SHAKE_CARDS = [
  { id: 's1', text: '每次握手都是两个人握的', lean: '∀ g ∈ w.events, pairIn w.people g = true',
    holds: (w) => w.events.every((g) => g.length === 2 && g[0] !== g[1] && g[0] < w.people && g[1] < w.people) },
  { id: 's2', text: '每人记的都是自己握手的次数', lean: '∀ i, i < w.people → w.wrote i = deg w.events i',
    holds: (w) => upTo(w.people).every((i) => wroteOf(w, i) === degOf(w, i)) },
  { id: 's3', text: '每两个人最多握一次手', lean: '∀ i, i < w.people → ∀ j, j < w.people → i < j → both w.events i j ≤ 1',
    holds: (w) => upTo(w.people).every((i) => upTo(w.people).every((j) => !(i < j) || w.events.filter((g) => g.includes(i) && g.includes(j)).length <= 1)) },
  { id: 's4', text: '一共来了四个人', lean: 'w.people = 4', holds: (w) => w.people === 4 },
  { id: 's5', text: '每个人都握过手', lean: '∀ i, i < w.people → 1 ≤ deg w.events i', holds: (w) => upTo(w.people).every((i) => degOf(w, i) >= 1) },
  { id: 's6', text: '每个人握手的次数都是双数', lean: '∀ i, i < w.people → deg w.events i % 2 = 0', holds: (w) => upTo(w.people).every((i) => degOf(w, i) % 2 === 0) },
];
const shakeFacts = (name, hl) => {
  const w = SHAKE_W[name];
  return { shake: { names: PEOPLE4.slice(0, w.people), events: w.events.map((g) => [...g]), wrote: upTo(w.people).map((i) => wroteOf(w, i)), hl } };
};

const SHAKE = {
  id: 'L25', mode: 'build', cmd: true, chapter: 3, name: '握手', view: 'shake', text: CH3_TEXT,
  scene: '四个朋友聚会，有人握了手，每两人最多握一次。散场后，每人都如实记下自己握了几次手。',
  original: '记的是单数的人，一定有双数个。',
  conclusion: '记的是单数的人，一定有双数个',
  conclusionShort: '记单数的人有双数个',
  aiSays: '我不信。大家想怎么握就怎么握，凭什么？',
  task: TASK,
  groupNames: { why: '' },
  blocks: blocksOf(SHAKE_CARDS, ['s3', 's1', 's6', 's5', 's2', 's4']),
  slots: slots3(),
  // 这关要连想两步：结论不变，只加引导，提示一步一步带到两条理由
  hints: [
    '先别管谁记了单数。每握一次手，大家记的次数加起来会多几？',
    '每握一次都多 2，所以大家记的加起来一定是双数。一堆数加起来是双数，里面的单数就只能两个两个成对。',
    '这两步各靠一条理由：一次握手是几个人的事，大家记得对不对。',
  ],
  cards: SHAKE_CARDS,
  W: SHAKE_W,
  known: { cards: ['s1', 's2', 's3', 's4'] },
  concl: (w) => upTo(w.people).filter((i) => wroteOf(w, i) % 2 === 1).length % 2 === 0,
  refute: {},
  unsure: {
    s5: { fail: 'kPair', hold: 'kTwo', why: '这里小刚和小华一次都没握。',
      sit: '说不定只有小明和小红握了一次手，小刚和小华谁都没握。', facts: () => shakeFacts('kPair', [2, 3]) },
    s6: { fail: 'kPath', hold: 'kRing', why: '这里小明和小刚都只握了 1 次，是单数。',
      sit: '说不定是这样：小明和小红握了手，小红又和小刚握了手。小明和小刚都只握了 1 次。', facts: () => shakeFacts('kPath', [0, 2]) },
  },
  counter: ['tri', 'miss'],
  counters: {
    tri: { miss: 's1', missing: '你没说一次握手是几个人',
      sit: '要是有一次是三个人把手叠在一起“握”的：小明、小红、小刚各记 1 次，记单数的就有 3 个人。',
      why: { s2: '每人记的都没错。', s3: '每两个人也只“握”了这一次。', s4: '这里也是四个人。' },
      whyNot: '记单数的有 3 个人，是单数个。', facts: () => shakeFacts('tri', [0, 1, 2]) },
    miss: { miss: 's2', missing: '你没说大家记得对不对',
      sit: '要是小刚记错了：他只握了 1 次手，却记成了 2 次。这样记单数的只有小明一个人。',
      why: { s1: '每次握手都是两个人。', s3: '每两个人最多握了一次。', s4: '这里也是四个人。' },
      whyNot: '记单数的只有小明一个，是单数个。', facts: () => shakeFacts('miss', [2]) },
  },
  needs: ['s1', 's2'],
  proofText(chosen) {
    return '较真照你的理由写了证明：每握一次手，正好有两个人各记 1 次，大家记的次数加起来就多 2。所以不管怎么握，加起来总是双数。'
      + '一堆数加起来是双数，里面的单数就得成对出现，所以记单数的人一定有双数个。这份证明不管多少人、怎么握都成立；Lean 检查的就是它。' + extraNote(this, chosen);
  },
  quip: '好吧，每次握手都给总数加 2，单数只能成对出现。我服了。',
  leanShow: [
    '-- p 个人；E：每次握手是哪几个人',
    '-- r i：i 号记的次数；deg E i：他真握了几次',
    '-- h1：每次都是两个人；h2：每人都记得没错',
    'theorem handshake (p : Nat)',
    '    (E : List (List Nat))',
    '    (r : Nat → Nat)',
    '    (h1 : ∀ g ∈ E, pairIn p g)',
    '    (h2 : ∀ i < p, r i = deg E i) :',
    '    oddCount r p % 2 = 0 := by',
    '  -- 单数的个数和次数之和同单双',
    '  rw [← sum_odd,',
    '    sumTo_congr r (deg E) p h2]',
    '  -- 次数之和是握手次数的两倍',
    '  rw [deg_sum p E h1]',
    '  omega',
  ].join('\n'),
  leanNote: 'sum_odd、sumTo_congr、deg_sum 是另外用归纳法证明的三条小定理：一堆数加起来，和其中单数的个数同单同双；记的和真握的一样，加起来也一样；每次握手给总数加 2。',
  leanLegend: '∀ 读作“每一个”，∈ 读作“是其中一个”，% 2 是除以 2 的余数：余 0 就是双数。',
  lean: {
    defs: `/-- sumTo f n：0 到 n - 1 号的 f 加起来 -/
def sumTo (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => sumTo f n + f n
/-- oddCount f n：0 到 n - 1 号里，f 是单数的有几个 -/
def oddCount (f : Nat → Nat) : Nat → Nat
  | 0 => 0
  | n + 1 => oddCount f n + f n % 2

/-- 一堆数加起来，和其中单数的个数同单同双 -/
theorem sum_odd (f : Nat → Nat) : ∀ n, sumTo f n % 2 = oddCount f n % 2 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo, oddCount]; omega

theorem sumTo_congr (f g : Nat → Nat) : ∀ n, (∀ i, i < n → f i = g i) → sumTo f n = sumTo g n := by
  intro n; induction n with
  | zero => intro _; rfl
  | succ n ih => intro h; simp only [sumTo]; rw [ih (fun i hi => h i (by omega)), h n (by omega)]

theorem sumTo_add (f g : Nat → Nat) : ∀ n, sumTo (fun i => f i + g i) n = sumTo f n + sumTo g n := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]; omega

theorem sumTo_zero : ∀ n, sumTo (fun _ => 0) n = 0 := by
  intro n; induction n with
  | zero => rfl
  | succ n ih => simp only [sumTo]; rw [ih]

theorem sumTo_ind (a : Nat) : ∀ n, sumTo (fun i => if i = a then 1 else 0) n = if a < n then 1 else 0 := by
  intro n; induction n with
  | zero => simp [sumTo]
  | succ n ih =>
    simp only [sumTo]; rw [ih]
    by_cases h1 : a < n
    · have h2 : n ≠ a := by omega
      have h3 : a < n + 1 := by omega
      simp [h1, h2, h3]
    · by_cases h2 : n = a
      · subst h2; simp
      · have h3 : ¬ a < n + 1 := by omega
        simp [h1, h2, h3]

/-- deg E i：i 号一共参加了几次握手（E 里有几次含 i） -/
def deg : List (List Nat) → Nat → Nat
  | [], _ => 0
  | g :: E, i => deg E i + (if i ∈ g then 1 else 0)

/-- both E i j：i 号和 j 号一起握了几次 -/
def both : List (List Nat) → Nat → Nat → Nat
  | [], _, _ => 0
  | g :: E, i, j => both E i j + (if i ∈ g ∧ j ∈ g then 1 else 0)

/-- 这次握手正好是在场的两个人（0 到 p - 1 号里两个不同的人） -/
def pairIn (p : Nat) : List Nat → Bool
  | [a, b] => a != b && decide (a < p) && decide (b < p)
  | _ => false

theorem pairIn_spec (p : Nat) (g : List Nat) (h : pairIn p g = true) : ∃ a b, g = [a, b] ∧ a ≠ b ∧ a < p ∧ b < p := by
  match g, h with
  | [a, b], h =>
    simp [pairIn] at h
    exact ⟨a, b, rfl, h.1.1, h.1.2, h.2⟩

/-- 每次握手都是两个人，大家握的次数加起来就是握手次数的两倍 -/
theorem deg_sum (p : Nat) : ∀ E : List (List Nat), (∀ g ∈ E, pairIn p g = true) → sumTo (deg E) p = 2 * E.length := by
  intro E
  induction E with
  | nil =>
    intro _
    have : deg [] = fun _ => 0 := by funext i; rfl
    rw [this, sumTo_zero]; rfl
  | cons g E ih =>
    intro h
    have hE := ih (fun g' hg' => h g' (List.mem_cons_of_mem _ hg'))
    obtain ⟨a, b, rfl, hab, ha, hb⟩ := pairIn_spec p g (h g (List.mem_cons_self ..))
    have hf : deg ([a, b] :: E) = fun i => deg E i + ((if i = a then 1 else 0) + (if i = b then 1 else 0)) := by
      funext i
      simp only [deg, List.mem_cons, List.not_mem_nil, or_false]
      by_cases h1 : i = a <;> by_cases h2 : i = b <;> simp_all
    rw [hf, sumTo_add, sumTo_add, sumTo_ind, sumTo_ind, hE]
    simp [ha, hb]
    omega

def nums (l : List Nat) (i : Nat) : Nat := l.getD i 0

/-- 一种情况：几个人（0 到 people - 1 号），每一次握手是哪几个人，每人记下的次数 -/
structure W where
  people : Nat
  events : List (List Nat)
  wrote : Nat → Nat

/-- 结论：记的是单数的人有双数个 -/
abbrev Concl (w : W) : Prop := oddCount w.wrote w.people % 2 = 0
`,
    enough: `theorem enough (w : W) (h_s1 : s1 w) (h_s2 : s2 w) : Concl w := handshake w.people w.events w.wrote h_s1 h_s2
`,
  },
};

const CH3_LEVELS = [BIRTHDAY, HONOR, TRASH, KEYDOORS, SHAKE];

// 一种挑法的键：卡片 id 排好序用逗号连起来（和 src/engine.mjs 查表时一样）
const cmdKey = (chosen) => [...chosen].sort().join(',');

// 场景说的都对得上吗（Known）
const knownIn = (L, name) => (L.known.world ? name === L.known.world : L.known.cards.every((id) => L.cards.find((c) => c.id === id).holds(L.W[name])));

// 每张卡：场景说过的（true）、和场景矛盾的（false）、场景没说的（unsure）
function statusOf(L, id) {
  const c = L.cards.find((x) => x.id === id);
  if (!c) throw new Error(`${L.id} 没有这张卡：${id}`);
  if (L.known.world) return c.holds(L.W[L.known.world]) ? 'true' : 'false';
  if (L.known.cards.includes(id)) return 'true';
  if (L.refute[id]) return 'false';
  if (L.unsure[id]) return 'unsure';
  throw new Error(`${L.id} 的“${c.text}”：没说它是对的、不对的还是不一定的`);
}

// 理由都对时：按顺序找第一种让所有理由都成立的反例情况（没有就该是理由够了）
const counterFor = (L, chosen) => L.counter.find((w) => chosen.every((id) => L.cards.find((c) => c.id === id).holds(L.W[w])));

// 构建时把一关的大白话模型从头核对一遍（gen-ch3.mjs 和测试都会调）
function checkLevel(L) {
  const card = (id) => L.cards.find((c) => c.id === id);
  const ids = L.cards.map((c) => c.id);
  const err = (m) => { throw new Error(`${L.id} ${L.name}：${m}`); };
  if (new Set(ids).size !== ids.length) err('卡片 id 重复');
  if (L.blocks.length !== L.cards.length || !L.blocks.every((b) => ids.includes(b.id))) err('积木和卡片对不上');
  for (const b of L.blocks) if (b.wrap && b.wrap.replace('\u200B', '').replace(/\u00A0/g, ' ') !== b.text) err(`${b.id} 折行的字和卡片对不上`);
  for (const k of L.counter) {
    const c = L.counters[k];
    if (!c.missing || !L.needs.includes(c.miss) || card(c.miss).holds(L.W[k])) err(`反例 ${k} 没说清缺的是哪张要用的卡`);
    // 面板上这句话要一行放得下（手机上一行 21 个字），免得最后两三个字单独折到下一行
    if ([...`${c.missing}，${L.text.short.then}`].length > 21) err(`反例 ${k} 的“${c.missing}”太长，一行放不下`);
  }
  for (const id of ids) {
    const st = statusOf(L, id);
    if (st === 'false') {
      const f = L.refute[id];
      if (!f || !f.why || !f.sit || !f.facts) err(`“${card(id).text}”不对，却没写为什么`);
      const wn = L.known.world || f.world;
      if (!wn || !knownIn(L, wn) || card(id).holds(L.W[wn])) err(`“${card(id).text}”配的情况 ${wn} 不对`);
    }
    if (st === 'unsure') {
      const u = L.unsure[id];
      if (!u.why || !u.sit || !u.facts) err(`“${card(id).text}”不一定，却没写为什么`);
      if (!knownIn(L, u.fail) || card(id).holds(L.W[u.fail])) err(`“${card(id).text}”不成立的情况 ${u.fail} 不对`);
      if (!knownIn(L, u.hold) || !card(id).holds(L.W[u.hold])) err(`“${card(id).text}”成立的情况 ${u.hold} 不对`);
    }
  }
  if (L.known.cards && L.known.cards.some((id) => statusOf(L, id) !== 'true')) err('场景说过的卡得是对的');
  for (const id of L.needs) if (statusOf(L, id) !== 'true') err(`够用的理由“${card(id).text}”得是对的`);
  // 场景里结论成立（拿几种对得上场景的情况看一眼；一般的证明交给 Lean）
  for (const name of Object.keys(L.W)) if (knownIn(L, name) && !L.concl(L.W[name])) err(`情况 ${name} 和场景对得上，结论却不成立`);
  for (const name of L.counter) {
    if (L.concl(L.W[name])) err(`反例情况 ${name} 里结论居然成立`);
    if (!L.counters[name] || !L.counters[name].sit || !L.counters[name].whyNot || !L.counters[name].facts) err(`反例情况 ${name} 没写说明`);
  }
  return true;
}

// 《较真》第 2 版的判定接口。
// 任何界面（包括 Claude Design 做的设计稿）都只通过这里拿关卡内容、拼句子、查判定、记录试玩结果。
// 对错全部来自 Lean 事先算好的 VERDICTS；这里只负责查表、拼句子和组织解释文字。
// 解释文字和 Lean 的对错在构建时已经逐个情况核对过（见 build/gen.mjs）；这里再查一次，不一致就报错。


// LEVEL_LIST：这一份接口里有哪些关，默认是前两章的二十关。第三章样品（build/build-ch3.mjs）在后面接上 src/levels-ch3.mjs 的关。
function makeEngine(VERDICTS, LEVEL_LIST = LEVELS) {
  const byId = Object.fromEntries(LEVEL_LIST.map((L) => [L.id, L]));
  const get = (id) => {
    const L = byId[id];
    if (!L) throw new Error(`没有这一关：${id}`);
    return L;
  };
  const verdictOf = (id) => VERDICTS.levels[id];

  const TEXT = {
    buildTask: '用下面的积木拼一句话，意思要和原话一模一样，让较真挑不出毛病。',
    // 用词约定：一句话在某种情况下是不是真的，一律说“成立 / 不成立”；“对 / 错”只用来说玩家的答案。
    yes: '成立', no: '不成立',
    loose: { title: '这句太松了！', summary: '这种情况下，原话不成立，你的句子却成立。意思一样的两句话不会这样，所以你的句子还得再收紧一点。' },
    strict: { title: '这句太严了！', summary: '这种情况下，原话成立，你的句子却不成立。意思一样的两句话不会这样，所以你的句子还得再放宽一点。' },
    pass: { title: '说准了！', quip: '好吧，这句我挑不出毛病。', explain: 'Lean 把所有可能的情况都检查了一遍（{情况数}）：每一种情况下，你的句子和原话要么都成立，要么都不成立，意思完全一样。较真找不到空子。' },
    huntMissSummary: '这种情况下，两句话都{成立或不成立}，看不出区别。换一种情况试试。',
    huntMiss: '还没抓到我。',
    huntWin: '抓到了！',
    huntWinQuip: '哼，这次算你厉害。',
    leanLegend: '∀ 读作“每一个”，∃ 读作“有一个”，∧ 读作“并且”，→ 读作“如果……就……”，¬ 读作“不”，≠ 读作“不是同一个”。',
  };

  // ---------- 关卡内容（给界面用的公开信息） ----------
  function publicLevel(L, i) {
    const groups = [...new Set((L.blocks || []).map((b) => b.group))];
    const base = {
      id: L.id, n: i + 1, mode: L.mode, tag: L.mode === 'build' ? '说准它' : '挑错',
      name: L.name.replace(/^挑错：/, ''), scene: L.scene, original: L.original,
      countNote: L.countNote, worlds: L.worlds, view: L.view, hints: [...(L.hints || [])], leanNote: L.leanNote,
    };
    if (L.cmd) {
      // 第三章“说服它”：积木是理由卡，句子是“因为……，所以……”；卡片都是一组，画成白色（g1）
      return {
        ...base,
        tag: L.text.tag, cmd: true, origLabel: L.text.origLabel, checkLabel: L.text.checkLabel, task: L.task, aiIntro: '', aiSays: L.aiSays, worlds: null,
        groups: groups.map((g, gi) => ({ id: g, name: L.groupNames[g], index: gi + 1 })),
        blocks: L.blocks.map((b) => ({ id: b.id, group: b.group, groupName: L.groupNames[b.group], groupIndex: groups.indexOf(b.group) + 1, text: b.text, ...(b.wrap ? { wrap: b.wrap } : {}) })),
        slots: L.slots.map((s) => ({ id: s.id, hint: s.hint, accepts: [...s.accepts] })),
        invalidMsg: null,
      };
    }
    if (L.mode === 'build') {
      return {
        ...base,
        task: TEXT.buildTask,
        groups: groups.map((g, gi) => ({ id: g, name: GROUP_NAMES[g], index: gi })),
        blocks: L.blocks.map((b) => ({ id: b.id, group: b.group, groupName: GROUP_NAMES[b.group], groupIndex: groups.indexOf(b.group), text: b.text })),
        slots: L.slots.map((s) => ({ id: s.id, hint: s.hint, accepts: [...s.accepts] })),
        invalidMsg: L.invalidMsg || null,
      };
    }
    return { ...base, task: L.goal, aiIntro: L.aiIntro, aiSays: L.aiSays, fixSays: L.fixSays };
  }
  const levels = LEVEL_LIST.map(publicLevel);
  const level = (id) => levels.find((l) => l.id === id) || get(id);

  // ---------- 情况：整数编号 ↔ 界面好画的样子 ----------
  function factsOf(id, w) {
    const L = get(id);
    const b = (p, ...a) => has(w, L.atoms, p, ...a);
    switch (L.view) {
      case 'trash': return { trash: R3.map((i) => b('Trash', i)) };
      case 'keys': return { opens: R3.map((k) => R3.map((d) => b('Opens', k, d))) };
      case 'gifts': return { gift: R3.map((x) => R3.map((y) => b('Gift', x, y))) };
      case 'late': return { late: R3.map((i) => b('Late', i)), paid: R3.map((i) => b('Paid', i)) };
      case 'rain': return { rain: R3.map((t) => b('Rain', t)), wet: R3.map((t) => b('Wet', t)) };
      default: throw new Error(`不认识的情况类型：${L.view}`);
    }
  }
  function situationOf(id, f) {
    const L = get(id);
    let w = 0;
    const set = (on, p, ...a) => { if (on) w |= 1 << bitOf(L.atoms, p, a); };
    switch (L.view) {
      case 'trash': R3.forEach((i) => set(f.trash[i], 'Trash', i)); break;
      case 'keys': R3.forEach((k) => R3.forEach((d) => set(f.opens[k][d], 'Opens', k, d))); break;
      case 'gifts': R3.forEach((x) => R3.forEach((y) => set(f.gift[x][y], 'Gift', x, y))); break;
      case 'late': R3.forEach((i) => { set(f.late[i], 'Late', i); set(f.paid[i], 'Paid', i); }); break;
      case 'rain': R3.forEach((t) => { set(f.rain[t], 'Rain', t); set(f.wet[t], 'Wet', t); }); break;
      default: throw new Error(`不认识的情况类型：${L.view}`);
    }
    return w;
  }
  const blankFacts = (id) => factsOf(id, 0);

  // 高亮：原因里点名的人、钥匙、门、日子（“三个人”“三天”算全部），
  // 再加上原因函数给的格子 cells（{key, door, open}）和送礼箭头 arrows（{from, to, gave}）。
  // 下标都从 0 开始；open / gave 是原因声称的状态，和这种情况的事实一致（构建时逐个核对过）。
  function highlightOf(texts, marks = []) {
    const s = texts.join(' ');
    const cells = [];
    const arrows = [];
    for (const m of marks) {
      if (!m) continue;
      for (const c of m.cells || []) if (!cells.some((x) => x.key === c.key && x.door === c.door)) cells.push({ ...c });
      for (const a of m.arrows || []) if (!arrows.some((x) => x.from === a.from && x.to === a.to)) arrows.push({ ...a });
    }
    return {
      people: R3.filter((i) => s.includes(PEOPLE[i]) || s.includes('三个人')),
      keys: R3.filter((k) => s.includes(`钥匙 ${KEYS[k]}`)),
      doors: R3.filter((d) => s.includes(`${DOORS[d]} 号门`)),
      days: R3.filter((t) => s.includes(DAYS[t]) || s.includes('三天')),
      cells,
      arrows,
    };
  }
  // 一行对比（原话 / 你的句子 / 较真的说法）：每行带自己的高亮，界面点哪一行就亮哪一行的
  const rowOf = (label, ok, text, mark) => ({ label, ok, text, highlight: highlightOf([text], [mark]) });
  function situation(id, w, blameTexts, blameMarks) {
    const L = get(id);
    return { id: w, text: L.describe(w), facts: factsOf(id, w), highlight: highlightOf(blameTexts, blameMarks) };
  }

  // ---------- 说准它：拼句子和检查 ----------
  // placement：按空格顺序排的积木 id 数组，空着的格子用 null。
  function sentence(id, placement) {
    const L = get(id);
    if (L.cmd) return cmdSentence(L, placement);
    const c = choiceOf(L, placement);
    const parts = [];
    for (const p of L.segments(c)) {
      if (typeof p === 'string') { if (p) parts.push({ kind: 'text', text: p }); continue; }
      const s = L.slots.find((x) => x.id === p.slot);
      const b = c[p.slot];
      parts.push({ kind: 'slot', slot: s.id, hint: s.hint, accepts: [...s.accepts], block: b ? { id: b.id, text: b.text, group: b.group } : null });
    }
    const full = isFull(placement);
    const valid = isValid(L, placement);
    return { parts, text: sentenceText(L, c), full, ready: full && valid, message: full && !valid ? L.invalidMsg || '这样拼不成一句话。' : null };
  }
  const accepts = (id, slotId, blockId) => {
    const L = get(id);
    const s = L.slots.find((x) => x.id === slotId);
    const b = L.blocks.find((x) => x.id === blockId);
    return !!(s && b && s.accepts.includes(b.group));
  };
  function check(id, placement) {
    const L = get(id);
    if (L.cmd) return cmdCheck(L, placement);
    if (L.mode !== 'build') throw new Error(`${id} 不是“说准它”关`);
    if (!isValid(L, placement)) throw new Error('句子还没拼好，不能检查');
    const c = choiceOf(L, placement);
    const text = sentenceText(L, c);
    const r = verdictOf(id).combos[keyOf(placement)];
    if (!r) throw new Error(`Lean 的判定里没有这句：${text}`);
    if (r.eq) {
      return {
        pass: true, sentence: text, title: TEXT.pass.title, quip: TEXT.pass.quip,
        explain: TEXT.pass.explain.replace('{情况数}', L.countNote),
        lean: { code: leanPretty(L.build(c)), note: L.leanNote, legend: TEXT.leanLegend, theorem: r.thm },
      };
    }
    const [iv, it, im] = L.intentReason(r.w);
    const [sv, st, sm] = L.reason(c, r.w);
    if (iv !== r.i || sv !== r.s || iv === sv) throw new Error(`${id} 的解释和 Lean 的判定对不上：${text}`);
    return {
      pass: false, kind: r.kind, sentence: text, title: TEXT[r.kind].title, summary: TEXT[r.kind].summary,
      situation: situation(id, r.w, [iv ? st : it], [iv ? sm : im]),
      original: rowOf('原话', iv, it, im),
      yours: rowOf('你的句子', sv, st, sm),
      lean: { theorem: r.thm },
    };
  }

  // ---------- 说服它（第三章）：理由卡放进“因为……，所以……” ----------
  // placement：三个理由格里的卡片 id，空着的格子用 null；不用填满，至少放一张才能检查。
  const chosenOf = (L, placement) => placement.filter(Boolean);
  const cmdText = (L, chosen) => `因为${chosen.map((id) => L.blocks.find((b) => b.id === id).text).join('，')}，所以${L.conclusion}。`;
  function cmdSentence(L, placement) {
    const chosen = chosenOf(L, placement);
    const parts = [{ kind: 'text', text: '因为' }];
    L.slots.forEach((s, k) => {
      const b = L.blocks.find((x) => x.id === placement[k]);
      parts.push({ kind: 'slot', slot: s.id, hint: s.hint, accepts: [...s.accepts], block: b ? { id: b.id, text: b.text, group: b.group } : null });
    });
    parts.push({ kind: 'text', text: `所以${L.conclusionShort || L.conclusion}。` });
    const ready = chosen.length > 0;
    return { parts, text: ready ? cmdText(L, chosen) : '', full: ready, ready, message: null };
  }
  // 网页这边的大白话模型（src/levels-ch3.mjs）和 Lean 的判定逐条核对，对不上就报错
  const cmdCard = (L, id) => L.cards.find((c) => c.id === id);
  const cmdKnownIn = (L, name) => (L.known.world ? name === L.known.world : L.known.cards.every((id) => cmdCard(L, id).holds(L.W[name])));
  function cmdStatus(L, v, id) {
    const st = v.cards[id] && v.cards[id].status;
    const c = cmdCard(L, id);
    const ok = st === 'true' ? (L.known.world ? c.holds(L.W[L.known.world]) : L.known.cards.includes(id))
      : st === 'false' ? !!L.refute[id] && cmdKnownIn(L, L.known.world || L.refute[id].world) && !c.holds(L.W[L.known.world || L.refute[id].world])
        : st === 'unsure' ? !!L.unsure[id] && v.cards[id].world === L.unsure[id].fail && cmdKnownIn(L, L.unsure[id].fail) && !c.holds(L.W[L.unsure[id].fail])
          : false;
    if (!ok) throw new Error(`${L.id} 的“${c.text}”：解释和 Lean 的判定对不上`);
    return st;
  }
  function cmdCheck(L, placement) {
    const chosen = chosenOf(L, placement);
    if (!chosen.length) throw new Error('还没放理由，不能检查');
    const T = L.text;
    const v = verdictOf(L.id);
    const text = cmdText(L, chosen);
    const card = (id) => cmdCard(L, id);
    // 1. 框里有不对或者不一定的理由：指出第一条（按框里的顺序）
    const bad = chosen.find((id) => cmdStatus(L, v, id) !== 'true');
    if (bad) {
      const isFalse = v.cards[bad].status === 'false';
      const f = isFalse ? L.refute[bad] : L.unsure[bad];
      const t = isFalse ? T.falseCard : T.unsure;
      return {
        pass: false, kind: isFalse ? 'false' : 'unsure', sentence: text, title: t.title, summary: t.summary,
        lead: f.lead || t.lead, mineLabel: T.mineLabel, card: bad,
        situation: { id: `${isFalse ? 'real' : 'maybe'}-${bad}`, text: f.sit, facts: f.facts(), highlight: {} },
        rows: [{ label: card(bad).text, ok: false, text: f.why }],
        lean: { theorem: v.cards[bad].thm },
      };
    }
    // 2. 理由都成立：查 Lean 的判定，够了就是证明，不够就有一种反例情况
    const r = v.sets[[...chosen].sort().join(',')];
    if (!r) throw new Error(`Lean 的判定里没有这种挑法：${text}`);
    const covered = L.needs.every((id) => chosen.includes(id));
    if (r.proved) {
      if (!covered) throw new Error(`${L.id}：Lean 说理由够了，网页的解释却不这么认为：${text}`);
      return {
        pass: true, sentence: text, title: T.pass.title, quip: L.quip, explain: L.proofText(chosen),
        lean: { code: L.leanShow, note: L.leanNote, legend: L.leanLegend || T.leanLegend, theorem: r.thm },
      };
    }
    const w = L.counters[r.world], world = L.W[r.world];
    const first = L.counter.find((x) => chosen.every((id) => card(id).holds(L.W[x])));
    if (covered || !w || !world || first !== r.world || L.concl(world) || !chosen.every((id) => card(id).holds(world) && w.why[id])
      || (w.miss && (chosen.includes(w.miss) || card(w.miss).holds(world)))) {
      throw new Error(`${L.id}：反例情况 ${r.world} 和网页的解释对不上：${text}`);
    }
    return {
      pass: false, kind: 'short', sentence: text, title: T.short.title, summary: T.short.summary,
      // 先说玩家没说的是哪件事，再给情况（直接甩出“有人记错了”的情况会让人摸不着头脑）
      lead: w.missing ? `${w.missing}，${T.short.then}` : T.short.lead, missing: w.miss || null, mineLabel: T.mineLabel,
      situation: { id: r.world, text: w.sit, facts: w.facts(), highlight: {} },
      rows: [...chosen.map((id) => ({ label: card(id).text, ok: true, text: w.why[id] })), { label: `结论：${L.conclusion}`, ok: false, text: w.whyNot }],
      lean: { theorem: r.thm },
    };
  }

  // ---------- 挑错：判断玩家摆的情况 ----------
  function judge(id, factsOrId) {
    const L = get(id);
    if (L.mode !== 'hunt') throw new Error(`${id} 不是“挑错”关`);
    const w = typeof factsOrId === 'number' ? factsOrId : situationOf(id, factsOrId);
    const v = verdictOf(id);
    const it = v.intentTbl[w] === '1';
    const at = v.aiTbl[w] === '1';
    const [iv, itext, imark] = L.intentReason(w);
    const [av, atext, amark] = L.aiReason(w);
    if (iv !== it || av !== at) throw new Error(`${id} 的解释和 Lean 的判定对不上：情况 ${w}`);
    const caught = it !== at;
    const blame = caught ? [it ? atext : itext] : it ? [] : [itext, atext];
    const blameMarks = caught ? [it ? amark : imark] : it ? [] : [imark, amark];
    return {
      caught, w,
      title: caught ? TEXT.huntWin : TEXT.huntMiss,
      quip: caught ? TEXT.huntWinQuip : null,
      summary: caught ? null : TEXT.huntMissSummary.replace('{成立或不成立}', it ? TEXT.yes : TEXT.no),
      // 没抓到时多说的一句引导（只有几关有，比如第 15、20 关，见 levels.mjs 的 nudge）
      nudge: !caught && L.nudge ? L.nudge(w, it, at) : null,
      explain: caught ? L.winText(w, it) : null,
      fixSays: caught ? L.fixSays : null,
      situation: situation(id, w, blame, blameMarks),
      original: rowOf('原话', it, itext, imark),
      ai: rowOf('较真的说法', at, atext, amark),
      lean: { original: leanPretty(L.intent), ai: leanPretty(L.ai), note: L.leanNote, legend: TEXT.leanLegend },
    };
  }

  // ---------- 试玩记录 ----------
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDur = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  function freshRecord() {
    return {
      v: 2, tester: '', startedAt: null,
      levels: Object.fromEntries(LEVEL_LIST.map((L) => [L.id, { t0: null, tEnd: null, attempts: 0, hints: 0, leanSeen: false, passed: false, skipped: false, log: [] }])),
      survey: { prefer: '', more: '', note: '' },
    };
  }
  // 存下的记录里少了新加的关（比如加关之前存的），就给新关补上空白记录，已经玩过的关照旧保留
  function upgrade(saved) {
    if (!saved || saved.v !== 2 || !saved.levels || typeof saved.levels !== 'object') return null;
    const fresh = freshRecord();
    const known = LEVEL_LIST.filter((L) => saved.levels[L.id]);
    if (!known.length) return null;
    for (const L of LEVEL_LIST) if (!saved.levels[L.id]) saved.levels[L.id] = fresh.levels[L.id];
    for (const id of Object.keys(saved.levels)) if (!byId[id]) delete saved.levels[id];
    if (!saved.survey) saved.survey = fresh.survey;
    return saved;
  }
  function recorder(saved) {
    const R = upgrade(saved) || freshRecord();
    const lv = (id) => { get(id); return R.levels[id]; };
    const open = (S) => !S.passed && !S.skipped;
    const status = (id) => { const S = lv(id); return S.passed ? '通过' : S.skipped ? '跳过' : '未完成'; };
    const time = (id) => { const S = lv(id); return S.t0 && S.tEnd ? fmtDur(S.tEnd - S.t0) : '—'; };
    // 有了选关页（2026-12-21 起），玩过的关还能再进去：过了的关再玩一遍不记（提交、提示都不算，还是通过）；
    // 跳过的关回来做对了，算通过（AI 页的 jiaozhen_ai_rec 也是这样）
    return {
      data: R,
      enter(id) { const S = lv(id); if (!R.startedAt) R.startedAt = Date.now(); if (!S.t0) S.t0 = Date.now(); },
      // via 是 'ask'：玩家同一关错了两次，结果面板主动问要不要看提示，玩家点了“看提示”（2026-12-22 起，另记在 hintsFromAsk）
      hint(id, via) { const S = lv(id); if (!S.passed) { S.hints += 1; if (via === 'ask') S.hintsFromAsk = (S.hintsFromAsk || 0) + 1; } },
      sawLean(id) { lv(id).leanSeen = true; },
      submitBuild(id, result) {
        const S = lv(id);
        if (S.passed) return;
        S.attempts += 1;
        const mark = { loose: '✗太松', strict: '✗太严', false: '✗有一条不对', unsure: '✗有一条不一定', short: '✗理由不够' };
        S.log.push(`${result.sentence}${result.pass ? '✓' : mark[result.kind]}`);
        if (result.pass) { S.passed = true; S.skipped = false; S.tEnd = Date.now(); }
      },
      submitHunt(id, result) {
        const S = lv(id);
        if (S.passed) return;
        S.attempts += 1;
        S.log.push(`情况 ${result.w} ${result.caught ? '✓' : '✗'}`);
        if (result.caught) { S.passed = true; S.skipped = false; S.tEnd = Date.now(); }
      },
      skip(id) { const S = lv(id); if (open(S)) { S.skipped = true; S.tEnd = Date.now(); } },
      setTester(name) { R.tester = String(name || ''); },
      setSurvey(key, value) { if (key in R.survey) R.survey[key] = String(value || ''); },
      status, time,
      text(now = new Date()) {
        const d = now;
        const lines = [
          // 有第三章的关（完整版、第三章样品）时标题写明关数，汇总脚本（server/summarize.mjs）两种都认
          levels.some((P) => P.cmd) ? `《较真》完整版试玩结果（${levels.length} 关）` : '《较真》试玩原型 v2 结果',
          `试玩者：${R.tester.trim() || '未填'}　时间：${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
        ];
        levels.forEach((P) => {
          const S = R.levels[P.id];
          let line = `第${P.n}关 ${P.name}（${P.tag}）：${status(P.id)}｜提交 ${S.attempts} 次｜用时 ${time(P.id)}｜提示 ${S.hints} 次`;
          line += `｜看过 Lean 写法：${S.leanSeen ? '是' : '否'}`;
          lines.push(line);
          if (S.log.length) lines.push(`　提交记录：${S.log.join('；')}`);
        });
        const first3 = levels.slice(0, 3).every((P) => R.levels[P.id].passed);
        lines.push(`前 3 关：${first3 ? '全部通过' : '没有全部通过'}（有没有靠讲解，由主持人另记）`);
        lines.push(`更喜欢哪种关：${R.survey.prefer || '未答'}`);
        lines.push(`再出 10 关还想玩吗：${R.survey.more || '未答'}`);
        lines.push(`卡住或有意思的地方：${R.survey.note.trim() || '未填'}`);
        return lines.join('\n');
      },
    };
  }

  return {
    meta: {
      lean: VERDICTS.lean, theorems: VERDICTS.theorems, sentences: VERDICTS.sentences,
      comparisons: VERDICTS.comparisons, axioms: VERDICTS.axioms, generatedAt: VERDICTS.generatedAt,
    },
    labels: { people: [...PEOPLE], keys: KEYS.map((k) => `钥匙 ${k}`), doors: DOORS.map((d) => `${d} 号门`), days: [...DAYS] },
    text: TEXT,
    levels, level,
    sentence, accepts, check,
    blankFacts, factsOf, situationOf, judge,
    recorder,
  };
}

root.Jiaozhen = makeEngine(VERDICTS, [...LEVELS, ...CH3_LEVELS]);
})(typeof window !== 'undefined' ? window : globalThis);
