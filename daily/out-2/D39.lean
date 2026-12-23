/-
  《较真》AI 关 D39（第 21 关 暑假作业）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D39

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人读没读完书、写没写日记 -/
structure W where
  read0 : Bool
  read1 : Bool
  read2 : Bool
  diary0 : Bool
  diary1 : Bool
  diary2 : Bool

def W.read (w : W) : Person → Bool
  | .xiaolin => w.read0
  | .xiaozhou => w.read1
  | .xiaowu => w.read2
/-- p 读完了一本书 -/
abbrev Read (w : W) (p : Person) : Prop := w.read p = true

def W.diary (w : W) : Person → Bool
  | .xiaolin => w.diary0
  | .xiaozhou => w.diary1
  | .xiaowu => w.diary2
/-- p 写了日记 -/
abbrev Diary (w : W) (p : Person) : Prop := w.diary p = true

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
/-- 有人两样都做完了 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, Read w p ∧ Diary w p
/-- 小林没读完书 -/
abbrev F2 (w : W) : Prop := ¬ Read w .xiaolin
/-- 小周没有两样都做完 -/
abbrev F3 (w : W) : Prop := ¬ (Read w .xiaozhou ∧ Diary w .xiaozhou)
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小吴两样都做完了 -/
abbrev C1 (w : W) : Prop := Read w .xiaowu ∧ Diary w .xiaowu
/-- 较真说：读完书的都写了日记 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Read w p → Diary w p
/-- 较真说：小周没写日记 -/
abbrev C3 (w : W) : Prop := ¬ Diary w .xiaozhou
/-- 较真说：有人没写日记 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ¬ Diary w p

def w11 : W := ⟨false, false, true, false, true, true⟩
def w15 : W := ⟨false, false, true, true, true, true⟩
def w25 : W := ⟨false, true, true, false, false, true⟩
def w29 : W := ⟨false, true, true, true, false, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w25 : Known w25 ∧ ¬ C2 w25 := by decide
theorem c2_w29 : Known w29 ∧ ¬ C2 w29 := by decide
theorem c3_w11 : Known w11 ∧ ¬ C3 w11 := by decide
theorem c3_w15 : Known w15 ∧ ¬ C3 w15 := by decide
theorem c4_w15 : Known w15 ∧ ¬ C4 w15 := by decide
end Jiaozhen.AI.D39
