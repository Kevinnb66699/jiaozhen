/-
  《较真》AI 关 D38（第 20 关 露天电影）。由 server/ai/ 生成，只用 Lean 核心库。
-/
namespace Jiaozhen.AI.D38

-- 玩家的理由多、句子里套着“每个”“有人”时，decide 要的 Decidable 实例会很大，放宽实例搜索的上限
set_option synthInstance.maxSize 8192
set_option synthInstance.maxHeartbeats 400000

/-- 人：xiaolin（小林）、xiaozhou（小周）、xiaowu（小吴） -/
inductive Person where
  | xiaolin | xiaozhou | xiaowu
  deriving DecidableEq, Repr

/-- 一种情况：每个人去没去看电影、带没带雨衣 -/
structure W where
  movie0 : Bool
  movie1 : Bool
  movie2 : Bool
  raincoat0 : Bool
  raincoat1 : Bool
  raincoat2 : Bool

def W.movie (w : W) : Person → Bool
  | .xiaolin => w.movie0
  | .xiaozhou => w.movie1
  | .xiaowu => w.movie2
/-- p 去看露天电影了 -/
abbrev Movie (w : W) (p : Person) : Prop := w.movie p = true

def W.raincoat (w : W) : Person → Bool
  | .xiaolin => w.raincoat0
  | .xiaozhou => w.raincoat1
  | .xiaowu => w.raincoat2
/-- p 带了雨衣 -/
abbrev Raincoat (w : W) (p : Person) : Prop := w.raincoat p = true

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
/-- 至少两个人去看电影了 -/
abbrev F1 (w : W) : Prop := ∃ p : Person, ∃ q : Person, p ≠ q ∧ Movie w p ∧ Movie w q
/-- 小林带了雨衣 -/
abbrev F2 (w : W) : Prop := Raincoat w .xiaolin
/-- 小周要是去了，就带了雨衣 -/
abbrev F3 (w : W) : Prop := Movie w .xiaozhou → Raincoat w .xiaozhou
/-- 场景说的全部 -/
abbrev Known (w : W) : Prop := F1 w ∧ F2 w ∧ F3 w
/-- 结论：（没有要说服的结论） -/
abbrev Concl (w : W) : Prop := Known w

-- 较真说的话
/-- 较真说：有人去了还带了雨衣 -/
abbrev C1 (w : W) : Prop := ∃ p : Person, Movie w p ∧ Raincoat w p
/-- 较真说：有人没去 -/
abbrev C2 (w : W) : Prop := ∃ p : Person, ¬ Movie w p
/-- 较真说：小林去看了电影 -/
abbrev C3 (w : W) : Prop := Movie w .xiaolin
/-- 较真说：小周没去的话就没带雨衣 -/
abbrev C4 (w : W) : Prop := ¬ Movie w .xiaozhou → ¬ Raincoat w .xiaozhou

def w30 : W := ⟨false, true, true, true, true, false⟩
def w31 : W := ⟨false, true, true, true, true, true⟩
def w46 : W := ⟨true, false, true, true, true, false⟩
def w47 : W := ⟨true, false, true, true, true, true⟩
def w62 : W := ⟨true, true, true, true, true, false⟩
def w63 : W := ⟨true, true, true, true, true, true⟩
theorem c1_ok : ∀ w : W, Known w → C1 w := by decide
theorem c2_w62 : Known w62 ∧ ¬ C2 w62 := by decide
theorem c2_w63 : Known w63 ∧ ¬ C2 w63 := by decide
theorem c3_w30 : Known w30 ∧ ¬ C3 w30 := by decide
theorem c3_w31 : Known w31 ∧ ¬ C3 w31 := by decide
theorem c4_w46 : Known w46 ∧ ¬ C4 w46 := by decide
theorem c4_w47 : Known w47 ∧ ¬ C4 w47 := by decide
end Jiaozhen.AI.D38
