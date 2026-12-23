/-
  《较真》AI 关 D07（第 7 关 早餐店）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D07

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人买没买包子、买没买豆浆 -/
structure W where
  bun0 : Bool
  bun1 : Bool
  bun2 : Bool
  milk0 : Bool
  milk1 : Bool
  milk2 : Bool

def W.bun (w : W) : Person → Bool
  | .xiaolin => w.bun0
  | .xiaozhou => w.bun1
  | .xiaowu => w.bun2
/-- p 买了包子 -/
abbrev Bun (w : W) (p : Person) : Prop := w.bun p = true

def W.milk (w : W) : Person → Bool
  | .xiaolin => w.milk0
  | .xiaozhou => w.milk1
  | .xiaowu => w.milk2
/-- p 买了豆浆 -/
abbrev Milk (w : W) (p : Person) : Prop := w.milk p = true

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
/-- 每个人至少买了包子和豆浆里的一样 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Bun w p ∨ Milk w p
/-- 小林没买包子 -/
abbrev F2 (w : W) : Prop := ¬ Bun w .xiaolin
/-- 小周买了豆浆 -/
abbrev F3 (w : W) : Prop := Milk w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林买了豆浆 -/
abbrev C1 (w : W) : Prop := Milk w .xiaolin
/-- 较真说：小周没买包子 -/
abbrev C2 (w : W) : Prop := ¬ Bun w .xiaozhou
/-- 较真说：三个人都买了豆浆 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, Milk w p
/-- 较真说：至少两个人买了豆浆 -/
abbrev C4 (w : W) : Prop := (Milk w .xiaolin ∧ Milk w .xiaozhou) ∨ (Milk w .xiaolin ∧ Milk w .xiaowu) ∨ (Milk w .xiaozhou ∧ Milk w .xiaowu)

def w14 : W := ⟨false, false, true, true, true, false⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w30 : W := ⟨false, true, true, true, true, false⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w23 : Known w23 ∧ ¬ C2 w23 := by decide
theorem c2_w30 : Known w30 ∧ ¬ C2 w30 := by decide
theorem c2_w31 : Known w31 ∧ ¬ C2 w31 := by decide
theorem c3_w14 : Known w14 ∧ ¬ C3 w14 := by decide
theorem c3_w30 : Known w30 ∧ ¬ C3 w30 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D07
