/-
  《较真》AI 关 D20（第 2 关 放学下雨）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D20

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人带没带伞、回家淋没淋湿 -/
structure W where
  umbrella0 : Bool
  umbrella1 : Bool
  umbrella2 : Bool
  wet0 : Bool
  wet1 : Bool
  wet2 : Bool

def W.umbrella (w : W) : Person → Bool
  | .xiaolin => w.umbrella0
  | .xiaozhou => w.umbrella1
  | .xiaowu => w.umbrella2
/-- p 带了伞 -/
abbrev Umbrella (w : W) (p : Person) : Prop := w.umbrella p = true

def W.wet (w : W) : Person → Bool
  | .xiaolin => w.wet0
  | .xiaozhou => w.wet1
  | .xiaowu => w.wet2
/-- p 回家路上淋湿了 -/
abbrev Wet (w : W) (p : Person) : Prop := w.wet p = true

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
/-- 带了伞的人都没淋湿 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Umbrella w p → ¬ Wet w p
/-- 小林带了伞 -/
abbrev F2 (w : W) : Prop := Umbrella w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小周没带伞 -/
abbrev C1 (w : W) : Prop := ¬ Umbrella w .xiaozhou
/-- 较真说：小林没淋湿 -/
abbrev C2 (w : W) : Prop := ¬ Wet w .xiaolin
/-- 较真说：没淋湿的人都带了伞 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, ¬ Wet w p → Umbrella w p
/-- 较真说：小吴淋湿的话就没带伞 -/
abbrev C4 (w : W) : Prop := Wet w .xiaowu → ¬ Umbrella w .xiaowu

def w32 : W := ⟨true, false, false, false, false, false⟩
def w33 : W := ⟨true, false, false, false, false, true⟩
def w34 : W := ⟨true, false, false, false, true, false⟩
def w40 : W := ⟨true, false, true, false, false, false⟩
def w48 : W := ⟨true, true, false, false, false, false⟩
def w49 : W := ⟨true, true, false, false, false, true⟩
def w56 : W := ⟨true, true, true, false, false, false⟩
theorem c1_w48 : Known w48 ∧ ¬ C1 w48 := by decide
theorem c1_w49 : Known w49 ∧ ¬ C1 w49 := by decide
theorem c1_w56 : Known w56 ∧ ¬ C1 w56 := by decide
theorem c2_ok : ∀ w : W, Known w → C2 w := by decide
theorem c3_w32 : Known w32 ∧ ¬ C3 w32 := by decide
theorem c3_w33 : Known w33 ∧ ¬ C3 w33 := by decide
theorem c3_w34 : Known w34 ∧ ¬ C3 w34 := by decide
theorem c3_w40 : Known w40 ∧ ¬ C3 w40 := by decide
theorem c3_w48 : Known w48 ∧ ¬ C3 w48 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D20
