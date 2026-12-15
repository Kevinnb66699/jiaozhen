/-
  《较真》试玩原型的全部判定。由 build/gen.mjs 生成，请勿手改。
  每个小世界用一个自然数 w 编码，每个事实占一位（位的含义见 src/levels.mjs 里各关的 atoms）。
  intent 是原话的意思，c0、c1…是玩家能拼出的每一种写法，ai 是“找茬”关里较真写错的那句。
  只用 Lean 核心库，不需要 Mathlib。
-/
set_option maxRecDepth 1000000

def table (n : Nat) (p : Nat → Prop) [DecidablePred p] : String :=
  (List.range n).foldl (fun s w => s.push (if decide (p w) then '1' else '0')) ""

namespace L1
def Trash (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
-- ∀ x, Trash x
def intent (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∀ x, Trash x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, Trash w x = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- ∀ x, ¬Trash x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, ¬ (Trash w x = true)
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- ∃ x, Trash x
def c2 (w : Nat) : Prop := ∃ x : Fin 3, Trash w x = true
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- ∃ x, ¬Trash x
def c3 (w : Nat) : Prop := ∃ x : Fin 3, ¬ (Trash w x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
end L1

namespace L2
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- ∃ k, ∀ d, Opens k d
def intent (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∀ d, ∃ k, Opens k d
def c0 (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- ∃ k, ∀ d, Opens k d
def c1 (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- ∃ d, ∃ k, Opens k d
def c2 (w : Nat) : Prop := ∃ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- ∃ k, ∃ d, Opens k d
def c3 (w : Nat) : Prop := ∃ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- ∀ d, ∀ k, Opens k d
def c4 (w : Nat) : Prop := ∀ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- ∀ k, ∀ d, Opens k d
def c5 (w : Nat) : Prop := ∀ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- ∃ d, ∀ k, Opens k d
def c6 (w : Nat) : Prop := ∃ d : Fin 3, ∀ k : Fin 3, Opens w k d = true
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- ∀ k, ∃ d, Opens k d
def c7 (w : Nat) : Prop := ∀ k : Fin 3, ∃ d : Fin 3, Opens w k d = true
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
end L2

namespace L3
def Gift (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def intent (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∀ x, ∃ y, y ≠ x ∧ Gift x y
def c0 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- ∀ x, ∃ y, y ≠ x ∧ Gift y x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- ∀ x, ∃ y, y ≠ x → Gift x y
def c2 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- ∀ x, ∃ y, y ≠ x → Gift y x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- ∀ x, ∃ y, Gift x y
def c4 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, Gift w x y = true
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- ∀ x, ∃ y, Gift y x
def c5 (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, Gift w y x = true
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- ∀ x, ∀ y, y ≠ x ∧ Gift x y
def c6 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- ∀ x, ∀ y, y ≠ x ∧ Gift y x
def c7 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- ∀ x, ∀ y, y ≠ x → Gift x y
def c8 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
-- ∀ x, ∀ y, y ≠ x → Gift y x
def c9 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c9 : DecidablePred c9 := fun w => by unfold c9; infer_instance
-- ∀ x, ∀ y, Gift x y
def c10 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, Gift w x y = true
instance dec_c10 : DecidablePred c10 := fun w => by unfold c10; infer_instance
-- ∀ x, ∀ y, Gift y x
def c11 (w : Nat) : Prop := ∀ x : Fin 3, ∀ y : Fin 3, Gift w y x = true
instance dec_c11 : DecidablePred c11 := fun w => by unfold c11; infer_instance
-- ∃ x, ∃ y, y ≠ x ∧ Gift x y
def c12 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c12 : DecidablePred c12 := fun w => by unfold c12; infer_instance
-- ∃ x, ∃ y, y ≠ x ∧ Gift y x
def c13 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c13 : DecidablePred c13 := fun w => by unfold c13; infer_instance
-- ∃ x, ∃ y, y ≠ x → Gift x y
def c14 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c14 : DecidablePred c14 := fun w => by unfold c14; infer_instance
-- ∃ x, ∃ y, y ≠ x → Gift y x
def c15 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c15 : DecidablePred c15 := fun w => by unfold c15; infer_instance
-- ∃ x, ∃ y, Gift x y
def c16 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, Gift w x y = true
instance dec_c16 : DecidablePred c16 := fun w => by unfold c16; infer_instance
-- ∃ x, ∃ y, Gift y x
def c17 (w : Nat) : Prop := ∃ x : Fin 3, ∃ y : Fin 3, Gift w y x = true
instance dec_c17 : DecidablePred c17 := fun w => by unfold c17; infer_instance
-- ∃ x, ∀ y, y ≠ x ∧ Gift x y
def c18 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) ∧ (Gift w x y = true)
instance dec_c18 : DecidablePred c18 := fun w => by unfold c18; infer_instance
-- ∃ x, ∀ y, y ≠ x ∧ Gift y x
def c19 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) ∧ (Gift w y x = true)
instance dec_c19 : DecidablePred c19 := fun w => by unfold c19; infer_instance
-- ∃ x, ∀ y, y ≠ x → Gift x y
def c20 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w x y = true)
instance dec_c20 : DecidablePred c20 := fun w => by unfold c20; infer_instance
-- ∃ x, ∀ y, y ≠ x → Gift y x
def c21 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, (y ≠ x) → (Gift w y x = true)
instance dec_c21 : DecidablePred c21 := fun w => by unfold c21; infer_instance
-- ∃ x, ∀ y, Gift x y
def c22 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, Gift w x y = true
instance dec_c22 : DecidablePred c22 := fun w => by unfold c22; infer_instance
-- ∃ x, ∀ y, Gift y x
def c23 (w : Nat) : Prop := ∃ x : Fin 3, ∀ y : Fin 3, Gift w y x = true
instance dec_c23 : DecidablePred c23 := fun w => by unfold c23; infer_instance
end L3

namespace L4
def Late (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Paid (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- ∀ x, Late x → Paid x
def intent (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∀ x, Late x → Paid x
def c0 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_c0 : DecidablePred c0 := fun w => by unfold c0; infer_instance
-- ∀ x, Late x → Late x
def c1 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) → (Late w x = true)
instance dec_c1 : DecidablePred c1 := fun w => by unfold c1; infer_instance
-- ∀ x, Late x ∧ Paid x
def c2 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c2 : DecidablePred c2 := fun w => by unfold c2; infer_instance
-- ∀ x, Late x ∧ Late x
def c3 (w : Nat) : Prop := ∀ x : Fin 3, (Late w x = true) ∧ (Late w x = true)
instance dec_c3 : DecidablePred c3 := fun w => by unfold c3; infer_instance
-- ∀ x, Paid x → Paid x
def c4 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Paid w x = true)
instance dec_c4 : DecidablePred c4 := fun w => by unfold c4; infer_instance
-- ∀ x, Paid x → Late x
def c5 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) → (Late w x = true)
instance dec_c5 : DecidablePred c5 := fun w => by unfold c5; infer_instance
-- ∀ x, Paid x ∧ Paid x
def c6 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) ∧ (Paid w x = true)
instance dec_c6 : DecidablePred c6 := fun w => by unfold c6; infer_instance
-- ∀ x, Paid x ∧ Late x
def c7 (w : Nat) : Prop := ∀ x : Fin 3, (Paid w x = true) ∧ (Late w x = true)
instance dec_c7 : DecidablePred c7 := fun w => by unfold c7; infer_instance
-- ∃ x, Late x → Paid x
def c8 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) → (Paid w x = true)
instance dec_c8 : DecidablePred c8 := fun w => by unfold c8; infer_instance
-- ∃ x, Late x → Late x
def c9 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) → (Late w x = true)
instance dec_c9 : DecidablePred c9 := fun w => by unfold c9; infer_instance
-- ∃ x, Late x ∧ Paid x
def c10 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Paid w x = true)
instance dec_c10 : DecidablePred c10 := fun w => by unfold c10; infer_instance
-- ∃ x, Late x ∧ Late x
def c11 (w : Nat) : Prop := ∃ x : Fin 3, (Late w x = true) ∧ (Late w x = true)
instance dec_c11 : DecidablePred c11 := fun w => by unfold c11; infer_instance
-- ∃ x, Paid x → Paid x
def c12 (w : Nat) : Prop := ∃ x : Fin 3, (Paid w x = true) → (Paid w x = true)
instance dec_c12 : DecidablePred c12 := fun w => by unfold c12; infer_instance
-- ∃ x, Paid x → Late x
def c13 (w : Nat) : Prop := ∃ x : Fin 3, (Paid w x = true) → (Late w x = true)
instance dec_c13 : DecidablePred c13 := fun w => by unfold c13; infer_instance
-- ∃ x, Paid x ∧ Paid x
def c14 (w : Nat) : Prop := ∃ x : Fin 3, (Paid w x = true) ∧ (Paid w x = true)
instance dec_c14 : DecidablePred c14 := fun w => by unfold c14; infer_instance
-- ∃ x, Paid x ∧ Late x
def c15 (w : Nat) : Prop := ∃ x : Fin 3, (Paid w x = true) ∧ (Late w x = true)
instance dec_c15 : DecidablePred c15 := fun w => by unfold c15; infer_instance
end L4

namespace L5
def Opens (w : Nat) (x y : Fin 3) : Bool := w.testBit (0 + x.val * 3 + y.val)
-- ∀ d, ∃ k, Opens k d
def intent (w : Nat) : Prop := ∀ d : Fin 3, ∃ k : Fin 3, Opens w k d = true
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∃ k, ∀ d, Opens k d
def ai (w : Nat) : Prop := ∃ k : Fin 3, ∀ d : Fin 3, Opens w k d = true
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L5

namespace L6
def Rain (w : Nat) (x : Fin 3) : Bool := w.testBit (0 + x.val)
def Wet (w : Nat) (x : Fin 3) : Bool := w.testBit (3 + x.val)
-- ∀ t, Rain t → Wet t
def intent (w : Nat) : Prop := ∀ t : Fin 3, (Rain w t = true) → (Wet w t = true)
instance dec_intent : DecidablePred intent := fun w => by unfold intent; infer_instance
-- ∀ t, Wet t → Rain t
def ai (w : Nat) : Prop := ∀ t : Fin 3, (Wet w t = true) → (Rain w t = true)
instance dec_ai : DecidablePred ai := fun w => by unfold ai; infer_instance
end L6

/-! ## 真值表：第 w 个字符是 1 表示这句话在世界 w 里成立 -/
#eval IO.println s!"T L1 intent {table 8 L1.intent}"
#eval IO.println s!"T L1 c0 {table 8 L1.c0}"
#eval IO.println s!"T L1 c1 {table 8 L1.c1}"
#eval IO.println s!"T L1 c2 {table 8 L1.c2}"
#eval IO.println s!"T L1 c3 {table 8 L1.c3}"
#eval IO.println s!"T L2 intent {table 512 L2.intent}"
#eval IO.println s!"T L2 c0 {table 512 L2.c0}"
#eval IO.println s!"T L2 c1 {table 512 L2.c1}"
#eval IO.println s!"T L2 c2 {table 512 L2.c2}"
#eval IO.println s!"T L2 c3 {table 512 L2.c3}"
#eval IO.println s!"T L2 c4 {table 512 L2.c4}"
#eval IO.println s!"T L2 c5 {table 512 L2.c5}"
#eval IO.println s!"T L2 c6 {table 512 L2.c6}"
#eval IO.println s!"T L2 c7 {table 512 L2.c7}"
#eval IO.println s!"T L3 intent {table 512 L3.intent}"
#eval IO.println s!"T L3 c0 {table 512 L3.c0}"
#eval IO.println s!"T L3 c1 {table 512 L3.c1}"
#eval IO.println s!"T L3 c2 {table 512 L3.c2}"
#eval IO.println s!"T L3 c3 {table 512 L3.c3}"
#eval IO.println s!"T L3 c4 {table 512 L3.c4}"
#eval IO.println s!"T L3 c5 {table 512 L3.c5}"
#eval IO.println s!"T L3 c6 {table 512 L3.c6}"
#eval IO.println s!"T L3 c7 {table 512 L3.c7}"
#eval IO.println s!"T L3 c8 {table 512 L3.c8}"
#eval IO.println s!"T L3 c9 {table 512 L3.c9}"
#eval IO.println s!"T L3 c10 {table 512 L3.c10}"
#eval IO.println s!"T L3 c11 {table 512 L3.c11}"
#eval IO.println s!"T L3 c12 {table 512 L3.c12}"
#eval IO.println s!"T L3 c13 {table 512 L3.c13}"
#eval IO.println s!"T L3 c14 {table 512 L3.c14}"
#eval IO.println s!"T L3 c15 {table 512 L3.c15}"
#eval IO.println s!"T L3 c16 {table 512 L3.c16}"
#eval IO.println s!"T L3 c17 {table 512 L3.c17}"
#eval IO.println s!"T L3 c18 {table 512 L3.c18}"
#eval IO.println s!"T L3 c19 {table 512 L3.c19}"
#eval IO.println s!"T L3 c20 {table 512 L3.c20}"
#eval IO.println s!"T L3 c21 {table 512 L3.c21}"
#eval IO.println s!"T L3 c22 {table 512 L3.c22}"
#eval IO.println s!"T L3 c23 {table 512 L3.c23}"
#eval IO.println s!"T L4 intent {table 64 L4.intent}"
#eval IO.println s!"T L4 c0 {table 64 L4.c0}"
#eval IO.println s!"T L4 c1 {table 64 L4.c1}"
#eval IO.println s!"T L4 c2 {table 64 L4.c2}"
#eval IO.println s!"T L4 c3 {table 64 L4.c3}"
#eval IO.println s!"T L4 c4 {table 64 L4.c4}"
#eval IO.println s!"T L4 c5 {table 64 L4.c5}"
#eval IO.println s!"T L4 c6 {table 64 L4.c6}"
#eval IO.println s!"T L4 c7 {table 64 L4.c7}"
#eval IO.println s!"T L4 c8 {table 64 L4.c8}"
#eval IO.println s!"T L4 c9 {table 64 L4.c9}"
#eval IO.println s!"T L4 c10 {table 64 L4.c10}"
#eval IO.println s!"T L4 c11 {table 64 L4.c11}"
#eval IO.println s!"T L4 c12 {table 64 L4.c12}"
#eval IO.println s!"T L4 c13 {table 64 L4.c13}"
#eval IO.println s!"T L4 c14 {table 64 L4.c14}"
#eval IO.println s!"T L4 c15 {table 64 L4.c15}"
#eval IO.println s!"T L5 intent {table 512 L5.intent}"
#eval IO.println s!"T L5 ai {table 512 L5.ai}"
#eval IO.println s!"T L6 intent {table 64 L6.intent}"
#eval IO.println s!"T L6 ai {table 64 L6.ai}"

/-! ## 核验
  错误写法：给出一个反例世界，证明它和原话在那里结论相反。
  正确写法：证明它和原话在全部世界里同真同假。
  找茬关：证明网页里用的两张真值表与定义完全一致。
-/
theorem L1_c0_equiv : ∀ w, w < 8 → (L1.c0 w ↔ L1.intent w) := by decide
theorem L1_c1_counter : L1.c1 0 ∧ ¬ L1.intent 0 := by decide
theorem L1_c2_counter : L1.c2 1 ∧ ¬ L1.intent 1 := by decide
theorem L1_c3_counter : L1.c3 0 ∧ ¬ L1.intent 0 := by decide
theorem L2_c0_counter : L2.c0 273 ∧ ¬ L2.intent 273 := by decide
theorem L2_c1_equiv : ∀ w, w < 512 → (L2.c1 w ↔ L2.intent w) := by decide
theorem L2_c2_counter : L2.c2 1 ∧ ¬ L2.intent 1 := by decide
theorem L2_c3_counter : L2.c3 1 ∧ ¬ L2.intent 1 := by decide
theorem L2_c4_counter : ¬ L2.c4 7 ∧ L2.intent 7 := by decide
theorem L2_c5_counter : ¬ L2.c5 7 ∧ L2.intent 7 := by decide
theorem L2_c6_counter : L2.c6 73 ∧ ¬ L2.intent 73 := by decide
theorem L2_c7_counter : L2.c7 73 ∧ ¬ L2.intent 73 := by decide
theorem L3_c0_equiv : ∀ w, w < 512 → (L3.c0 w ↔ L3.intent w) := by decide
theorem L3_c1_counter : L3.c1 14 ∧ ¬ L3.intent 14 := by decide
theorem L3_c2_counter : L3.c2 0 ∧ ¬ L3.intent 0 := by decide
theorem L3_c3_counter : L3.c3 0 ∧ ¬ L3.intent 0 := by decide
theorem L3_c4_counter : L3.c4 73 ∧ ¬ L3.intent 73 := by decide
theorem L3_c5_counter : L3.c5 7 ∧ ¬ L3.intent 7 := by decide
theorem L3_c6_counter : ¬ L3.c6 74 ∧ L3.intent 74 := by decide
theorem L3_c7_counter : ¬ L3.c7 74 ∧ L3.intent 74 := by decide
theorem L3_c8_counter : ¬ L3.c8 74 ∧ L3.intent 74 := by decide
theorem L3_c9_counter : ¬ L3.c9 74 ∧ L3.intent 74 := by decide
theorem L3_c10_counter : ¬ L3.c10 74 ∧ L3.intent 74 := by decide
theorem L3_c11_counter : ¬ L3.c11 74 ∧ L3.intent 74 := by decide
theorem L3_c12_counter : L3.c12 2 ∧ ¬ L3.intent 2 := by decide
theorem L3_c13_counter : L3.c13 2 ∧ ¬ L3.intent 2 := by decide
theorem L3_c14_counter : L3.c14 0 ∧ ¬ L3.intent 0 := by decide
theorem L3_c15_counter : L3.c15 0 ∧ ¬ L3.intent 0 := by decide
theorem L3_c16_counter : L3.c16 1 ∧ ¬ L3.intent 1 := by decide
theorem L3_c17_counter : L3.c17 1 ∧ ¬ L3.intent 1 := by decide
theorem L3_c18_counter : ¬ L3.c18 74 ∧ L3.intent 74 := by decide
theorem L3_c19_counter : ¬ L3.c19 74 ∧ L3.intent 74 := by decide
theorem L3_c20_counter : L3.c20 6 ∧ ¬ L3.intent 6 := by decide
theorem L3_c21_counter : L3.c21 36 ∧ ¬ L3.intent 36 := by decide
theorem L3_c22_counter : L3.c22 7 ∧ ¬ L3.intent 7 := by decide
theorem L3_c23_counter : L3.c23 73 ∧ ¬ L3.intent 73 := by decide
theorem L4_c0_equiv : ∀ w, w < 64 → (L4.c0 w ↔ L4.intent w) := by decide
theorem L4_c1_counter : L4.c1 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c2_counter : ¬ L4.c2 9 ∧ L4.intent 9 := by decide
theorem L4_c3_counter : ¬ L4.c3 9 ∧ L4.intent 9 := by decide
theorem L4_c4_counter : L4.c4 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c5_counter : L4.c5 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c6_counter : ¬ L4.c6 9 ∧ L4.intent 9 := by decide
theorem L4_c7_counter : ¬ L4.c7 9 ∧ L4.intent 9 := by decide
theorem L4_c8_counter : L4.c8 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c9_counter : L4.c9 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c10_counter : L4.c10 11 ∧ ¬ L4.intent 11 := by decide
theorem L4_c11_counter : L4.c11 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c12_counter : L4.c12 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c13_counter : L4.c13 1 ∧ ¬ L4.intent 1 := by decide
theorem L4_c14_counter : L4.c14 10 ∧ ¬ L4.intent 10 := by decide
theorem L4_c15_counter : L4.c15 11 ∧ ¬ L4.intent 11 := by decide
def L5.intentTable : Nat := 13407807929942597099573082276125047674962491612408910673174102496459876702709339992266679755316964743974104085633069519698545371371194297389537858146058368
theorem L5_intent_table : ∀ w, w < 512 → decide (L5.intent w) = L5.intentTable.testBit w := by decide
def L5.aiTable : Nat := 13407807929942597099572610958408273485417115052318319521006280778908561827445542546742780145761442462032553281158857376310740354055440770315093133068632192
theorem L5_ai_table : ∀ w, w < 512 → decide (L5.ai w) = L5.aiTable.testBit w := by decide
def L6.intentTable : Nat := 18398668001051476737
theorem L6_intent_table : ∀ w, w < 64 → decide (L6.intent w) = L6.intentTable.testBit w := by decide
def L6.aiTable : Nat := 9277592187330931455
theorem L6_ai_table : ∀ w, w < 64 → decide (L6.ai w) = L6.aiTable.testBit w := by decide

/-! ## 检查：所有定理都没有用 sorry，也没有用 native_decide -/
#print axioms L1_c0_equiv
#print axioms L1_c1_counter
#print axioms L1_c2_counter
#print axioms L1_c3_counter
#print axioms L2_c0_counter
#print axioms L2_c1_equiv
#print axioms L2_c2_counter
#print axioms L2_c3_counter
#print axioms L2_c4_counter
#print axioms L2_c5_counter
#print axioms L2_c6_counter
#print axioms L2_c7_counter
#print axioms L3_c0_equiv
#print axioms L3_c1_counter
#print axioms L3_c2_counter
#print axioms L3_c3_counter
#print axioms L3_c4_counter
#print axioms L3_c5_counter
#print axioms L3_c6_counter
#print axioms L3_c7_counter
#print axioms L3_c8_counter
#print axioms L3_c9_counter
#print axioms L3_c10_counter
#print axioms L3_c11_counter
#print axioms L3_c12_counter
#print axioms L3_c13_counter
#print axioms L3_c14_counter
#print axioms L3_c15_counter
#print axioms L3_c16_counter
#print axioms L3_c17_counter
#print axioms L3_c18_counter
#print axioms L3_c19_counter
#print axioms L3_c20_counter
#print axioms L3_c21_counter
#print axioms L3_c22_counter
#print axioms L3_c23_counter
#print axioms L4_c0_equiv
#print axioms L4_c1_counter
#print axioms L4_c2_counter
#print axioms L4_c3_counter
#print axioms L4_c4_counter
#print axioms L4_c5_counter
#print axioms L4_c6_counter
#print axioms L4_c7_counter
#print axioms L4_c8_counter
#print axioms L4_c9_counter
#print axioms L4_c10_counter
#print axioms L4_c11_counter
#print axioms L4_c12_counter
#print axioms L4_c13_counter
#print axioms L4_c14_counter
#print axioms L4_c15_counter
#print axioms L5_intent_table
#print axioms L5_ai_table
#print axioms L6_intent_table
#print axioms L6_ai_table
