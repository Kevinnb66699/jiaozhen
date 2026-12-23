/-
  《较真》AI 关 D35（第 17 关 选组长）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D35

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人当没当组长、发没发言 -/
structure W where
  leader0 : Bool
  leader1 : Bool
  leader2 : Bool
  speak0 : Bool
  speak1 : Bool
  speak2 : Bool

def W.leader (w : W) : Person → Bool
  | .xiaolin => w.leader0
  | .xiaozhou => w.leader1
  | .xiaowu => w.leader2
/-- p 当了组长 -/
abbrev Leader (w : W) (p : Person) : Prop := w.leader p = true

def W.speak (w : W) : Person → Bool
  | .xiaolin => w.speak0
  | .xiaozhou => w.speak1
  | .xiaowu => w.speak2
/-- p 讨论时发了言 -/
abbrev Speak (w : W) (p : Person) : Prop := w.speak p = true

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
/-- 正好一个人当了组长 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, Leader w p ∧ ∀ q : Person, Leader w q → q = p
/-- 小林发了言 -/
abbrev F2 (w : W) : Prop := Speak w .xiaolin
/-- 小周没当组长，也没发言 -/
abbrev F3 (w : W) : Prop := ¬ Leader w .xiaozhou ∧ ¬ Speak w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：组长是小林或小吴 -/
abbrev C1 (w : W) : Prop := Leader w .xiaolin ∨ Leader w .xiaowu
/-- 较真说：当组长的都发了言 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Leader w p → Speak w p
/-- 较真说：小吴发言了 -/
abbrev C3 (w : W) : Prop := Speak w .xiaowu
/-- 较真说：小林当了组长 -/
abbrev C4 (w : W) : Prop := Leader w .xiaolin

def w12 : W := ⟨false, false, true, true, false, false⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w36 : W := ⟨true, false, false, true, false, false⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w12 : Known w12 ∧ ¬ C2 w12 := by decide
theorem c3_w12 : Known w12 ∧ ¬ C3 w12 := by decide
theorem c3_w36 : Known w36 ∧ ¬ C3 w36 := by decide
theorem c4_w12 : Known w12 ∧ ¬ C4 w12 := by decide
theorem c4_w13 : Known w13 ∧ ¬ C4 w13 := by decide
end Jiaozhen.AI.D35
