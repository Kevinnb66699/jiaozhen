/-
  《较真》AI 关 D24（第 6 关 满分奖状）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D24

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人考没考满分、领没领到奖状 -/
structure W where
  full0 : Bool
  full1 : Bool
  full2 : Bool
  award0 : Bool
  award1 : Bool
  award2 : Bool

def W.full (w : W) : Person → Bool
  | .xiaolin => w.full0
  | .xiaozhou => w.full1
  | .xiaowu => w.full2
/-- p 考了满分 -/
abbrev Full (w : W) (p : Person) : Prop := w.full p = true

def W.award (w : W) : Person → Bool
  | .xiaolin => w.award0
  | .xiaozhou => w.award1
  | .xiaowu => w.award2
/-- p 领到了奖状 -/
abbrev Award (w : W) (p : Person) : Prop := w.award p = true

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
/-- 考了满分的都能领到奖状 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Full w p → Award w p
/-- 至少两个人没考满分 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ ¬ Full w p ∧ ¬ Full w q
/-- 小林没领到奖状 -/
abbrev F3 (w : W) : Prop := ¬ Award w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林没考满分 -/
abbrev C1 (w : W) : Prop := ¬ Full w .xiaolin
/-- 较真说：有人领到了奖状 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, Award w p
/-- 较真说：小周领到了奖状 -/
abbrev C3 (w : W) : Prop := Award w .xiaozhou
/-- 较真说：没满分的都没奖状 -/
abbrev C4 (w : W) : Prop := ∀ p : Person, ¬ Full w p → ¬ Award w p

def w0 : W := ⟨false, false, false, false, false, false⟩
def w1 : W := ⟨false, false, false, false, false, true⟩
def w2 : W := ⟨false, false, false, false, true, false⟩
def w3 : W := ⟨false, false, false, false, true, true⟩
def w9 : W := ⟨false, false, true, false, false, true⟩
def w11 : W := ⟨false, false, true, false, true, true⟩
def w19 : W := ⟨false, true, false, false, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w0 : Known w0 ∧ ¬ C2 w0 := by decide
theorem c3_w0 : Known w0 ∧ ¬ C3 w0 := by decide
theorem c3_w1 : Known w1 ∧ ¬ C3 w1 := by decide
theorem c3_w9 : Known w9 ∧ ¬ C3 w9 := by decide
theorem c4_w1 : Known w1 ∧ ¬ C4 w1 := by decide
theorem c4_w2 : Known w2 ∧ ¬ C4 w2 := by decide
theorem c4_w3 : Known w3 ∧ ¬ C4 w3 := by decide
theorem c4_w11 : Known w11 ∧ ¬ C4 w11 := by decide
theorem c4_w19 : Known w19 ∧ ¬ C4 w19 := by decide
end Jiaozhen.AI.D24
