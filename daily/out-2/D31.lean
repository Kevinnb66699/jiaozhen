/-
  《较真》AI 关 D31（第 13 关 流感请假）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D31

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人发没发烧、请没请假 -/
structure W where
  fever0 : Bool
  fever1 : Bool
  fever2 : Bool
  leave0 : Bool
  leave1 : Bool
  leave2 : Bool

def W.fever (w : W) : Person → Bool
  | .xiaolin => w.fever0
  | .xiaozhou => w.fever1
  | .xiaowu => w.fever2
/-- p 发烧了 -/
abbrev Fever (w : W) (p : Person) : Prop := w.fever p = true

def W.leave (w : W) : Person → Bool
  | .xiaolin => w.leave0
  | .xiaozhou => w.leave1
  | .xiaowu => w.leave2
/-- p 请假在家 -/
abbrev Leave (w : W) (p : Person) : Prop := w.leave p = true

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
/-- 发烧的人都请假了 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Fever w p → Leave w p
/-- 小林没发烧 -/
abbrev F2 (w : W) : Prop := ¬ Fever w .xiaolin
/-- 小林和小周里，正好一个请了假 -/
abbrev F3 (w : W) : Prop := (Leave w .xiaolin ∧ ¬ Leave w .xiaozhou) ∨ (¬ Leave w .xiaolin ∧ Leave w .xiaozhou)
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周请假了 -/
abbrev C1 (w : W) : Prop := Leave w .xiaozhou
/-- 较真说：有人没发烧也没请假 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, ¬ Fever w p ∧ ¬ Leave w p
/-- 较真说：小吴请假了 -/
abbrev C3 (w : W) : Prop := Leave w .xiaowu
/-- 较真说：有人发烧了 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, Fever w p

def w2 : W := ⟨false, false, false, false, true, false⟩
def w3 : W := ⟨false, false, false, false, true, true⟩
def w4 : W := ⟨false, false, false, true, false, false⟩
def w5 : W := ⟨false, false, false, true, false, true⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w18 : W := ⟨false, true, false, false, true, false⟩
theorem c1_w4 : Known w4 ∧ ¬ C1 w4 := by decide
theorem c1_w5 : Known w5 ∧ ¬ C1 w5 := by decide
theorem c1_w13 : Known w13 ∧ ¬ C1 w13 := by decide
theorem c2_ok : ∀ w : W, Known w → C2 w := by decide
theorem c3_w2 : Known w2 ∧ ¬ C3 w2 := by decide
theorem c3_w4 : Known w4 ∧ ¬ C3 w4 := by decide
theorem c3_w18 : Known w18 ∧ ¬ C3 w18 := by decide
theorem c4_w2 : Known w2 ∧ ¬ C4 w2 := by decide
theorem c4_w3 : Known w3 ∧ ¬ C4 w3 := by decide
theorem c4_w4 : Known w4 ∧ ¬ C4 w4 := by decide
theorem c4_w5 : Known w5 ∧ ¬ C4 w5 := by decide
end Jiaozhen.AI.D31
