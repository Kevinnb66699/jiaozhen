/-
  《较真》AI 关 D29（第 11 关 春游零食）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D29

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人带没带水果、带没带饼干 -/
structure W where
  fruit0 : Bool
  fruit1 : Bool
  fruit2 : Bool
  cookie0 : Bool
  cookie1 : Bool
  cookie2 : Bool

def W.fruit (w : W) : Person → Bool
  | .xiaolin => w.fruit0
  | .xiaozhou => w.fruit1
  | .xiaowu => w.fruit2
/-- p 带了水果 -/
abbrev Fruit (w : W) (p : Person) : Prop := w.fruit p = true

def W.cookie (w : W) : Person → Bool
  | .xiaolin => w.cookie0
  | .xiaozhou => w.cookie1
  | .xiaowu => w.cookie2
/-- p 带了饼干 -/
abbrev Cookie (w : W) (p : Person) : Prop := w.cookie p = true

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
/-- 小林带了水果 -/
abbrev F1 (w : W) : Prop := Fruit w .xiaolin
/-- 小周没带水果 -/
abbrev F2 (w : W) : Prop := ¬ Fruit w .xiaozhou
/-- 有人水果和饼干都带了 -/
abbrev F3 (w : W) : Prop := ∃ p : Person, Fruit w p ∧ Cookie w p
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小林带了饼干 -/
abbrev C1 (w : W) : Prop := Cookie w .xiaolin
/-- 较真说：带水果的都带了饼干 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Fruit w p → Cookie w p
/-- 较真说：小林没饼干的话小吴两样都带 -/
abbrev C3 (w : W) : Prop := ¬ Cookie w .xiaolin → Fruit w .xiaowu ∧ Cookie w .xiaowu
/-- 较真说：小吴带了水果 -/
abbrev C4 (w : W) : Prop := Fruit w .xiaowu

def w36 : W := ⟨true, false, false, true, false, false⟩
def w37 : W := ⟨true, false, false, true, false, true⟩
def w38 : W := ⟨true, false, false, true, true, false⟩
def w39 : W := ⟨true, false, false, true, true, true⟩
def w41 : W := ⟨true, false, true, false, false, true⟩
def w43 : W := ⟨true, false, true, false, true, true⟩
def w44 : W := ⟨true, false, true, true, false, false⟩
def w46 : W := ⟨true, false, true, true, true, false⟩
theorem c1_w41 : Known w41 ∧ ¬ C1 w41 := by decide
theorem c1_w43 : Known w43 ∧ ¬ C1 w43 := by decide
theorem c2_w41 : Known w41 ∧ ¬ C2 w41 := by decide
theorem c2_w43 : Known w43 ∧ ¬ C2 w43 := by decide
theorem c2_w44 : Known w44 ∧ ¬ C2 w44 := by decide
theorem c2_w46 : Known w46 ∧ ¬ C2 w46 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w36 : Known w36 ∧ ¬ C4 w36 := by decide
theorem c4_w37 : Known w37 ∧ ¬ C4 w37 := by decide
theorem c4_w38 : Known w38 ∧ ¬ C4 w38 := by decide
theorem c4_w39 : Known w39 ∧ ¬ C4 w39 := by decide
end Jiaozhen.AI.D29
