/-
  《较真》AI 关 D27（第 9 关 交作文）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D27

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人是不是班长、交没交作文 -/
structure W where
  monitor0 : Bool
  monitor1 : Bool
  monitor2 : Bool
  essay0 : Bool
  essay1 : Bool
  essay2 : Bool

def W.monitor (w : W) : Person → Bool
  | .xiaolin => w.monitor0
  | .xiaozhou => w.monitor1
  | .xiaowu => w.monitor2
/-- p 是班长 -/
abbrev Monitor (w : W) (p : Person) : Prop := w.monitor p = true

def W.essay (w : W) : Person → Bool
  | .xiaolin => w.essay0
  | .xiaozhou => w.essay1
  | .xiaowu => w.essay2
/-- p 交了作文 -/
abbrev Essay (w : W) (p : Person) : Prop := w.essay p = true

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
/-- 正好一个人当了班长 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, Monitor w p ∧ ∀ q : Person, Monitor w q → q = p
/-- 小林当了班长 -/
abbrev F2 (w : W) : Prop := Monitor w .xiaolin
/-- 有人交了作文 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Essay w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周不是班长 -/
abbrev C1 (w : W) : Prop := ¬ Monitor w .xiaozhou
/-- 较真说：小林交了作文 -/
abbrev C2 (w : W) : Prop := Essay w .xiaolin
/-- 较真说：有人没交作文 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ¬ Essay w p
/-- 较真说：至少两个人不是班长 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ ¬ Monitor w p ∧ ¬ Monitor w q

def w33 : W := ⟨true, false, false, false, false, true⟩
def w34 : W := ⟨true, false, false, false, true, false⟩
def w35 : W := ⟨true, false, false, false, true, true⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w33 : Known w33 ∧ ¬ C2 w33 := by decide
theorem c2_w34 : Known w34 ∧ ¬ C2 w34 := by decide
theorem c2_w35 : Known w35 ∧ ¬ C2 w35 := by decide
theorem c3_w39 : Known w39 ∧ ¬ C3 w39 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D27
