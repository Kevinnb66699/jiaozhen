/-
  《较真》AI 关 D01（第 1 关 外卖）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D01

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人的外卖超没超时、拿没拿到优惠券 -/
structure W where
  late0 : Bool
  late1 : Bool
  late2 : Bool
  coupon0 : Bool
  coupon1 : Bool
  coupon2 : Bool

def W.late (w : W) : Person → Bool
  | .xiaolin => w.late0
  | .xiaozhou => w.late1
  | .xiaowu => w.late2
/-- p 的外卖超时了 -/
abbrev Late (w : W) (p : Person) : Prop := w.late p = true

def W.coupon (w : W) : Person → Bool
  | .xiaolin => w.coupon0
  | .xiaozhou => w.coupon1
  | .xiaowu => w.coupon2
/-- p 拿到了优惠券 -/
abbrev Coupon (w : W) (p : Person) : Prop := w.coupon p = true

instance (q : Person → Prop) [DecidablePred q] : Decidable (∀ p, q p) :=
  decidable_of_iff (q .xiaolin ∧ q .xiaozhou ∧ q .xiaowu)
    ⟨fun ⟨h0, h1, h2⟩ p => by cases p <;> assumption, fun h => ⟨h _, h _, h _⟩⟩

instance (q : Person → Prop) [DecidablePred q] : Decidable (∃ p, q p) :=
  decidable_of_iff (q .xiaolin ∨ q .xiaozhou ∨ q .xiaowu)
    ⟨fun h => by rcases h with h | h | h <;> exact ⟨_, h⟩,
     fun ⟨p, h⟩ => by cases p <;> simp_all⟩

/-- 情况一共 64 种：对每一种都成立，就是对所有情况都成立 -/
instance (q : W → Prop) [DecidablePred q] : Decidable (∀ w, q w) :=
  decidable_of_iff (∀ a0 a1 a2 a3 a4 a5 : Bool, q ⟨a0, a1, a2, a3, a4, a5⟩)
    ⟨fun h w => by cases w; exact h _ _ _ _ _ _, fun h _ _ _ _ _ _ => h _⟩

/-- 全部 64 种情况，第一个开关变得最慢（和 src/levels-ai.mjs 的 worldBits 一样） -/
def allW : List W :=
  let bs := [false, true]
  bs.flatMap fun a0 =>
  bs.flatMap fun a1 =>
  bs.flatMap fun a2 =>
  bs.flatMap fun a3 =>
  bs.flatMap fun a4 =>
  bs.flatMap fun a5 =>
  [⟨a0, a1, a2, a3, a4, a5⟩]

/-- 一句话在每种情况下成不成立，写成一串 0 和 1 -/
def table (f : W → Bool) : String := allW.foldl (fun s w => s ++ (if f w then "1" else "0")) ""

-- 场景说的事
/-- 超时送到的，都赔一张优惠券 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Late w p → Coupon w p
/-- 小周拿到了优惠券 -/
abbrev F2 (w : W) : Prop := Coupon w .xiaozhou
/-- 小吴的外卖准时送到了 -/
abbrev F3 (w : W) : Prop := ¬ Late w .xiaowu
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周的外卖超时了 -/
abbrev C1 (w : W) : Prop := Late w .xiaozhou
/-- 较真说：小吴没拿到优惠券 -/
abbrev C2 (w : W) : Prop := ¬ Coupon w .xiaowu
/-- 较真说：小林没拿到券的话，他的外卖就没超时 -/
abbrev C3 (w : W) : Prop := ¬ Coupon w .xiaolin → ¬ Late w .xiaolin
/-- 较真说：至少有一份外卖超时了 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, Late w p

def w2 : W := ⟨false, false, false, false, true, false⟩
def w3 : W := ⟨false, false, false, false, true, true⟩
def w6 : W := ⟨false, false, false, true, true, false⟩
def w7 : W := ⟨false, false, false, true, true, true⟩
def w19 : W := ⟨false, true, false, false, true, true⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w38 : W := ⟨true, false, false, true, true, false⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
def w55 : W := ⟨true, true, false, true, true, true⟩
theorem c1_w2 : Known w2 ∧ ¬ C1 w2 := by decide
theorem c1_w3 : Known w3 ∧ ¬ C1 w3 := by decide
theorem c1_w6 : Known w6 ∧ ¬ C1 w6 := by decide
theorem c1_w7 : Known w7 ∧ ¬ C1 w7 := by decide
theorem c1_w38 : Known w38 ∧ ¬ C1 w38 := by decide
theorem c1_w39 : Known w39 ∧ ¬ C1 w39 := by decide
theorem c2_w3 : Known w3 ∧ ¬ C2 w3 := by decide
theorem c2_w7 : Known w7 ∧ ¬ C2 w7 := by decide
theorem c2_w19 : Known w19 ∧ ¬ C2 w19 := by decide
theorem c2_w23 : Known w23 ∧ ¬ C2 w23 := by decide
theorem c2_w39 : Known w39 ∧ ¬ C2 w39 := by decide
theorem c2_w55 : Known w55 ∧ ¬ C2 w55 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w2 : Known w2 ∧ ¬ C4 w2 := by decide
theorem c4_w3 : Known w3 ∧ ¬ C4 w3 := by decide
theorem c4_w6 : Known w6 ∧ ¬ C4 w6 := by decide
theorem c4_w7 : Known w7 ∧ ¬ C4 w7 := by decide
end Jiaozhen.AI.D01
