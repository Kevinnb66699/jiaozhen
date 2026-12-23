/-
  《较真》AI 关 D22（第 4 关 早读迟到）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D22

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人迟没迟到、在不在门口站着读 -/
structure W where
  late0 : Bool
  late1 : Bool
  late2 : Bool
  stand0 : Bool
  stand1 : Bool
  stand2 : Bool

def W.late (w : W) : Person → Bool
  | .xiaolin => w.late0
  | .xiaozhou => w.late1
  | .xiaowu => w.late2
/-- p 早读迟到了 -/
abbrev Late (w : W) (p : Person) : Prop := w.late p = true

def W.stand (w : W) : Person → Bool
  | .xiaolin => w.stand0
  | .xiaozhou => w.stand1
  | .xiaowu => w.stand2
/-- p 在门口站着读 -/
abbrev Stand (w : W) (p : Person) : Prop := w.stand p = true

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
/-- 迟到的人都要在门口站着读 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Late w p → Stand w p
/-- 有人迟到了 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Late w p
/-- 小林没迟到 -/
abbrev F3 (w : W) : Prop := ¬ Late w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周在门口站着 -/
abbrev C1 (w : W) : Prop := Stand w .xiaozhou
/-- 较真说：只有一个人迟到 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, Late w p ∧ ∀ q : Person, Late w q → q = p
/-- 较真说：有人在门口站着 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, Stand w p
/-- 较真说：小吴站门口的话就是迟到了 -/
abbrev C4 (w : W) : Prop := Stand w .xiaowu → Late w .xiaowu

def w9 : W := ⟨false, false, true, false, false, true⟩
def w13 : W := ⟨false, false, true, true, false, true⟩
def w19 : W := ⟨false, true, false, false, true, true⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w27 : W := ⟨false, true, true, false, true, true⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
theorem c1_w9 : Known w9 ∧ ¬ C1 w9 := by decide
theorem c1_w13 : Known w13 ∧ ¬ C1 w13 := by decide
theorem c2_w27 : Known w27 ∧ ¬ C2 w27 := by decide
theorem c2_w31 : Known w31 ∧ ¬ C2 w31 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w19 : Known w19 ∧ ¬ C4 w19 := by decide
theorem c4_w23 : Known w23 ∧ ¬ C4 w23 := by decide
end Jiaozhen.AI.D22
