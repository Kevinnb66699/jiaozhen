/-
  《较真》AI 关 D42（第 24 关 动物园）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D42

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人买没买地图、看没看到熊猫 -/
structure W where
  map0 : Bool
  map1 : Bool
  map2 : Bool
  panda0 : Bool
  panda1 : Bool
  panda2 : Bool

def W.map (w : W) : Person → Bool
  | .xiaolin => w.map0
  | .xiaozhou => w.map1
  | .xiaowu => w.map2
/-- p 买了地图 -/
abbrev Map (w : W) (p : Person) : Prop := w.map p = true

def W.panda (w : W) : Person → Bool
  | .xiaolin => w.panda0
  | .xiaozhou => w.panda1
  | .xiaowu => w.panda2
/-- p 看到了熊猫 -/
abbrev Panda (w : W) (p : Person) : Prop := w.panda p = true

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
/-- 有人买了地图，也看到了熊猫 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, Map w p ∧ Panda w p
/-- 有人没买地图，也看到了熊猫 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, ¬ Map w p ∧ Panda w p
/-- 小林看到了熊猫 -/
abbrev F3 (w : W) : Prop := Panda w .xiaolin
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：至少两个人看到熊猫 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Panda w p ∧ Panda w q
/-- 较真说：买地图的都看到了熊猫 -/
abbrev C2 (w : W) : Prop := ∀ p : Person, Map w p → Panda w p
/-- 较真说：没买地图的都看到熊猫 -/
abbrev C3 (w : W) : Prop := ∀ p : Person, ¬ Map w p → Panda w p
/-- 较真说：小林买了地图 -/
abbrev C4 (w : W) : Prop := Map w .xiaolin

def w13 : W := ⟨false, false, true, true, false, true⟩
def w15 : W := ⟨false, false, true, true, true, true⟩
def w22 : W := ⟨false, true, false, true, true, false⟩
def w23 : W := ⟨false, true, false, true, true, true⟩
def w29 : W := ⟨false, true, true, true, false, true⟩
def w30 : W := ⟨false, true, true, true, true, false⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
def w37 : W := ⟨true, false, false, true, false, true⟩
def w38 : W := ⟨true, false, false, true, true, false⟩
def w46 : W := ⟨true, false, true, true, true, false⟩
def w53 : W := ⟨true, true, false, true, false, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w29 : Known w29 ∧ ¬ C2 w29 := by decide
theorem c2_w30 : Known w30 ∧ ¬ C2 w30 := by decide
theorem c2_w46 : Known w46 ∧ ¬ C2 w46 := by decide
theorem c2_w53 : Known w53 ∧ ¬ C2 w53 := by decide
theorem c3_w13 : Known w13 ∧ ¬ C3 w13 := by decide
theorem c3_w22 : Known w22 ∧ ¬ C3 w22 := by decide
theorem c3_w37 : Known w37 ∧ ¬ C3 w37 := by decide
theorem c3_w38 : Known w38 ∧ ¬ C3 w38 := by decide
theorem c4_w13 : Known w13 ∧ ¬ C4 w13 := by decide
theorem c4_w15 : Known w15 ∧ ¬ C4 w15 := by decide
theorem c4_w22 : Known w22 ∧ ¬ C4 w22 := by decide
theorem c4_w23 : Known w23 ∧ ¬ C4 w23 := by decide
theorem c4_w29 : Known w29 ∧ ¬ C4 w29 := by decide
theorem c4_w30 : Known w30 ∧ ¬ C4 w30 := by decide
theorem c4_w31 : Known w31 ∧ ¬ C4 w31 := by decide
end Jiaozhen.AI.D42
