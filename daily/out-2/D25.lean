/-
  《较真》AI 关 D25（第 7 关 年会抽奖）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D25

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人抽没抽中一等奖、上没上台 -/
structure W where
  prize0 : Bool
  prize1 : Bool
  prize2 : Bool
  stage0 : Bool
  stage1 : Bool
  stage2 : Bool

def W.prize (w : W) : Person → Bool
  | .xiaolin => w.prize0
  | .xiaozhou => w.prize1
  | .xiaowu => w.prize2
/-- p 抽中了一等奖 -/
abbrev Prize (w : W) (p : Person) : Prop := w.prize p = true

def W.stage (w : W) : Person → Bool
  | .xiaolin => w.stage0
  | .xiaozhou => w.stage1
  | .xiaowu => w.stage2
/-- p 上台了 -/
abbrev Stage (w : W) (p : Person) : Prop := w.stage p = true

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
/-- 抽中一等奖的人都要上台 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Prize w p → Stage w p
/-- 正好一个人抽中了一等奖 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Prize w p ∧ ∀ q : Person, Prize w q → q = p
/-- 小林上台了 -/
abbrev F3 (w : W) : Prop := Stage w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林抽中了一等奖 -/
abbrev C1 (w : W) : Prop := Prize w .xiaolin
/-- 较真说：有人抽中了也上了台 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, Prize w p ∧ Stage w p
/-- 较真说：有人没上台 -/
abbrev C3 (w : W) : Prop := ∃ p : Person, ¬ Stage w p
/-- 较真说：至少两个人没抽中 -/
abbrev C4 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ ¬ Prize w p ∧ ¬ Prize w q

def w13 : W := ⟨false, false, true, true, false, true⟩
def w15 : W := ⟨false, false, true, true, true, true⟩
def w22 : W := ⟨false, true, false, true, true, false⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
theorem c1_w13 : Known w13 ∧ ¬ C1 w13 := by decide
theorem c1_w15 : Known w15 ∧ ¬ C1 w15 := by decide
theorem c1_w22 : Known w22 ∧ ¬ C1 w22 := by decide
theorem c1_w23 : Known w23 ∧ ¬ C1 w23 := by decide
theorem c2_ok : ∀ w : W, Known w → C2 w := by decide
theorem c3_w15 : Known w15 ∧ ¬ C3 w15 := by decide
theorem c3_w23 : Known w23 ∧ ¬ C3 w23 := by decide
theorem c3_w39 : Known w39 ∧ ¬ C3 w39 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D25
