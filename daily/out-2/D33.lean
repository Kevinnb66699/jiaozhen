/-
  《较真》AI 关 D33（第 15 关 周末爬山）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D33

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人去没去爬山、带没带相机 -/
structure W where
  hike0 : Bool
  hike1 : Bool
  hike2 : Bool
  camera0 : Bool
  camera1 : Bool
  camera2 : Bool

def W.hike (w : W) : Person → Bool
  | .xiaolin => w.hike0
  | .xiaozhou => w.hike1
  | .xiaowu => w.hike2
/-- p 去爬山了 -/
abbrev Hike (w : W) (p : Person) : Prop := w.hike p = true

def W.camera (w : W) : Person → Bool
  | .xiaolin => w.camera0
  | .xiaozhou => w.camera1
  | .xiaowu => w.camera2
/-- p 带了相机 -/
abbrev Camera (w : W) (p : Person) : Prop := w.camera p = true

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
/-- 至少两个人去爬山了 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Hike w p ∧ Hike w q
/-- 小林带了相机 -/
abbrev F2 (w : W) : Prop := Camera w .xiaolin
/-- 小周去了，但没带相机 -/
abbrev F3 (w : W) : Prop := Hike w .xiaozhou ∧ ¬ Camera w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人去了还带了相机 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, Hike w p ∧ Camera w p
/-- 较真说：有人没去爬山 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, ¬ Hike w p
/-- 较真说：小林小周正好一个带相机 -/
abbrev C3 (w : W) : Prop := (Camera w .xiaolin ∧ ¬ Camera w .xiaozhou) ∨ (¬ Camera w .xiaolin ∧ Camera w .xiaozhou)
/-- 较真说：小林去爬山了 -/
abbrev C4 (w : W) : Prop := Hike w .xiaolin

def w28 : W := ⟨false, true, true, true, false, false⟩
def w29 : W := ⟨false, true, true, true, false, true⟩
def w60 : W := ⟨true, true, true, true, false, false⟩
def w61 : W := ⟨true, true, true, true, false, true⟩
theorem c1_w28 : Known w28 ∧ ¬ C1 w28 := by decide
theorem c2_w60 : Known w60 ∧ ¬ C2 w60 := by decide
theorem c2_w61 : Known w61 ∧ ¬ C2 w61 := by decide
theorem c3_ok : ∀ w : W, Known w → C3 w := by decide
theorem c4_w28 : Known w28 ∧ ¬ C4 w28 := by decide
theorem c4_w29 : Known w29 ∧ ¬ C4 w29 := by decide
end Jiaozhen.AI.D33
