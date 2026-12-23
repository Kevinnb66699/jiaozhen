/-
  《较真》AI 关 D37（第 19 关 看球赛）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D37

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人买没买可乐、买没买薯片 -/
structure W where
  cola0 : Bool
  cola1 : Bool
  cola2 : Bool
  chips0 : Bool
  chips1 : Bool
  chips2 : Bool

def W.cola (w : W) : Person → Bool
  | .xiaolin => w.cola0
  | .xiaozhou => w.cola1
  | .xiaowu => w.cola2
/-- p 买了可乐 -/
abbrev Cola (w : W) (p : Person) : Prop := w.cola p = true

def W.chips (w : W) : Person → Bool
  | .xiaolin => w.chips0
  | .xiaozhou => w.chips1
  | .xiaowu => w.chips2
/-- p 买了薯片 -/
abbrev Chips (w : W) (p : Person) : Prop := w.chips p = true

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
/-- 有人可乐和薯片都买了 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, Cola w p ∧ Chips w p
/-- 小林没买可乐 -/
abbrev F2 (w : W) : Prop := ¬ Cola w .xiaolin
/-- 小周和小吴里，正好一个买了薯片 -/
abbrev F3 (w : W) : Prop := (Chips w .xiaozhou ∧ ¬ Chips w .xiaowu) ∨ (¬ Chips w .xiaozhou ∧ Chips w .xiaowu)
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周有薯片的话也有可乐 -/
abbrev C1 (w : W) : Prop := Chips w .xiaozhou → Cola w .xiaozhou
/-- 较真说：买可乐的都买了薯片 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Cola w p → Chips w p
/-- 较真说：小周买了可乐 -/
abbrev C3 (w : W) : Prop := Cola w .xiaozhou
/-- 较真说：有人可乐薯片都没买 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ¬ Cola w p ∧ ¬ Chips w p

def w9 : W := ⟨false, false, true, false, false, true⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w25 : W := ⟨false, true, true, false, false, true⟩
def w26 : W := ⟨false, true, true, false, true, false⟩
def w29 : W := ⟨false, true, true, true, false, true⟩
def w30 : W := ⟨false, true, true, true, true, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w25 : Known w25 ∧ ¬ C2 w25 := by decide
theorem c2_w26 : Known w26 ∧ ¬ C2 w26 := by decide
theorem c2_w29 : Known w29 ∧ ¬ C2 w29 := by decide
theorem c2_w30 : Known w30 ∧ ¬ C2 w30 := by decide
theorem c3_w9 : Known w9 ∧ ¬ C3 w9 := by decide
theorem c3_w13 : Known w13 ∧ ¬ C3 w13 := by decide
theorem c4_w29 : Known w29 ∧ ¬ C4 w29 := by decide
theorem c4_w30 : Known w30 ∧ ¬ C4 w30 := by decide
end Jiaozhen.AI.D37
