/-
  《较真》AI 关 D05（第 5 关 春游）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D05

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人喝没喝生水、拉没拉肚子 -/
structure W where
  drank0 : Bool
  drank1 : Bool
  drank2 : Bool
  sick0 : Bool
  sick1 : Bool
  sick2 : Bool

def W.drank (w : W) : Person → Bool
  | .xiaolin => w.drank0
  | .xiaozhou => w.drank1
  | .xiaowu => w.drank2
/-- p 喝了河里的生水 -/
abbrev Drank (w : W) (p : Person) : Prop := w.drank p = true

def W.sick (w : W) : Person → Bool
  | .xiaolin => w.sick0
  | .xiaozhou => w.sick1
  | .xiaowu => w.sick2
/-- p 拉肚子了 -/
abbrev Sick (w : W) (p : Person) : Prop := w.sick p = true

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
/-- 喝了河里生水的人都拉肚子了 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Drank w p → Sick w p
/-- 小周没拉肚子 -/
abbrev F2 (w : W) : Prop := ¬ Sick w .xiaozhou
/-- 小吴拉肚子了 -/
abbrev F3 (w : W) : Prop := Sick w .xiaowu
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小吴喝了生水 -/
abbrev C1 (w : W) : Prop := Drank w .xiaowu
/-- 较真说：小周没喝生水 -/
abbrev C2 (w : W) : Prop := ¬ Drank w .xiaozhou
/-- 较真说：小林没喝生水的话，他就没拉肚子 -/
abbrev C3 (w : W) : Prop := ¬ Drank w .xiaolin → ¬ Sick w .xiaolin
/-- 较真说：有人喝了生水还拉了肚子 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, Drank w p ∧ Sick w p

def w1 : W := ⟨false, false, false, false, false, true⟩
def w5 : W := ⟨false, false, false, true, false, true⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w37 : W := ⟨true, false, false, true, false, true⟩
theorem c1_w1 : Known w1 ∧ ¬ C1 w1 := by decide
theorem c1_w5 : Known w5 ∧ ¬ C1 w5 := by decide
theorem c1_w37 : Known w37 ∧ ¬ C1 w37 := by decide
theorem c2_ok : ∀ w : W, Known w → C2 w := by decide
theorem c3_w5 : Known w5 ∧ ¬ C3 w5 := by decide
theorem c3_w13 : Known w13 ∧ ¬ C3 w13 := by decide
theorem c4_w1 : Known w1 ∧ ¬ C4 w1 := by decide
theorem c4_w5 : Known w5 ∧ ¬ C4 w5 := by decide
end Jiaozhen.AI.D05
