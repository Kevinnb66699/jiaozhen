/-
  《较真》AI 关 D19（第 1 关 小红花）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D19

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人交没交作业、本子上有没有小红花 -/
structure W where
  hw0 : Bool
  hw1 : Bool
  hw2 : Bool
  flower0 : Bool
  flower1 : Bool
  flower2 : Bool

def W.hw (w : W) : Person → Bool
  | .xiaolin => w.hw0
  | .xiaozhou => w.hw1
  | .xiaowu => w.hw2
/-- p 交了作业 -/
abbrev Hw (w : W) (p : Person) : Prop := w.hw p = true

def W.flower (w : W) : Person → Bool
  | .xiaolin => w.flower0
  | .xiaozhou => w.flower1
  | .xiaowu => w.flower2
/-- p 的本子上有小红花 -/
abbrev Flower (w : W) (p : Person) : Prop := w.flower p = true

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
/-- 三个人都交了作业 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Hw w p
/-- 有人的本子上有小红花 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Flower w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周有小红花 -/
abbrev C1 (w : W) : Prop := Flower w .xiaozhou
/-- 较真说：只有一个人有小红花 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, Flower w p ∧ ∀ q : Person, Flower w q → q = p
/-- 较真说：有人交了作业又有红花 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, Hw w p ∧ Flower w p
/-- 较真说：有人没有小红花 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ¬ Flower w p

def w57 : W := ⟨true, true, true, false, false, true⟩
def w59 : W := ⟨true, true, true, false, true, true⟩
def w60 : W := ⟨true, true, true, true, false, false⟩
def w61 : W := ⟨true, true, true, true, false, true⟩
def w62 : W := ⟨true, true, true, true, true, false⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_w57 : Known w57 ∧ ¬ C1 w57 := by decide
theorem c1_w60 : Known w60 ∧ ¬ C1 w60 := by decide
theorem c1_w61 : Known w61 ∧ ¬ C1 w61 := by decide
theorem c2_w59 : Known w59 ∧ ¬ C2 w59 := by decide
theorem c2_w61 : Known w61 ∧ ¬ C2 w61 := by decide
theorem c2_w62 : Known w62 ∧ ¬ C2 w62 := by decide
theorem c2_w63 : Known w63 ∧ ¬ C2 w63 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w63 : Known w63 ∧ ¬ C4 w63 := by decide
end Jiaozhen.AI.D19
