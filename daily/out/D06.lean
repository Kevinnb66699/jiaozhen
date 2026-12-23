/-
  《较真》AI 关 D06（第 6 关 聚会）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D06

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人收没收到请柬、来没来聚会 -/
structure W where
  invited0 : Bool
  invited1 : Bool
  invited2 : Bool
  came0 : Bool
  came1 : Bool
  came2 : Bool

def W.invited (w : W) : Person → Bool
  | .xiaolin => w.invited0
  | .xiaozhou => w.invited1
  | .xiaowu => w.invited2
/-- p 收到了请柬 -/
abbrev Invited (w : W) (p : Person) : Prop := w.invited p = true

def W.came (w : W) : Person → Bool
  | .xiaolin => w.came0
  | .xiaozhou => w.came1
  | .xiaowu => w.came2
/-- p 来了聚会 -/
abbrev Came (w : W) (p : Person) : Prop := w.came p = true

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
/-- 只有收到请柬的人才能进门 -/
abbrev F1 (w : W) : Prop := ∀ p : Person, Came w p → Invited w p
/-- 有人收到了请柬却没来 -/
abbrev F2 (w : W) : Prop := ∃ p : Person, Invited w p ∧ ¬ Came w p
/-- 小吴来了 -/
abbrev F3 (w : W) : Prop := Came w .xiaowu
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：小吴收到了请柬 -/
abbrev C1 (w : W) : Prop := Invited w .xiaowu
/-- 较真说：小林收到请柬却没来 -/
abbrev C2 (w : W) : Prop := Invited w .xiaolin ∧ ¬ Came w .xiaolin
/-- 较真说：小周收到请柬的话，他就来了 -/
abbrev C3 (w : W) : Prop := Invited w .xiaozhou → Came w .xiaozhou
/-- 较真说：小周没请柬的话，他就没来 -/
abbrev C4 (w : W) : Prop := ¬ Invited w .xiaozhou → ¬ Came w .xiaozhou

def w25 : W := ⟨false, true, true, false, false, true⟩
def w57 : W := ⟨true, true, true, false, false, true⟩
def w61 : W := ⟨true, true, true, true, false, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w25 : Known w25 ∧ ¬ C2 w25 := by decide
theorem c2_w61 : Known w61 ∧ ¬ C2 w61 := by decide
theorem c3_w25 : Known w25 ∧ ¬ C3 w25 := by decide
theorem c3_w57 : Known w57 ∧ ¬ C3 w57 := by decide
theorem c3_w61 : Known w61 ∧ ¬ C3 w61 := by decide
theorem c4_ok : ∀ w : W, Known w → C4 w := by decide
end Jiaozhen.AI.D06
