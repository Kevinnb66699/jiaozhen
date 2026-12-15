/-
  最小技术验证：一关“立约”关卡的裁判。
  场景：3 个人，关系 F x y 表示“x 把 y 当朋友”。
  本意：每个人都有一个（不是自己的）朋友。
  一个“世界”就是一种朋友关系，用 0..511 的整数按位编码（3×3 = 9 位）。
-/

def F (w : Nat) (x y : Fin 3) : Bool := w.testBit (x.val * 3 + y.val)

/-- 标准答案：每个人都有一个不是自己的朋友。 -/
def ref (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, y ≠ x ∧ F w x y = true

/-- 玩家 A：把量词顺序搭反了（“有一个人是所有人的朋友”）。 -/
def playerA (w : Nat) : Prop := ∃ y : Fin 3, ∀ x : Fin 3, y ≠ x → F w x y = true

/-- 玩家 B：漏了“不是自己”这个前提。 -/
def playerB (w : Nat) : Prop := ∀ x : Fin 3, ∃ y : Fin 3, F w x y = true

/-- 玩家 C：换了一种写法，但意思相同（“不存在只可能和自己做朋友的人”）。 -/
def playerC (w : Nat) : Prop := ¬ ∃ x : Fin 3, ∀ y : Fin 3, F w x y = true → y = x

instance : DecidablePred ref := fun w => by unfold ref; infer_instance
instance : DecidablePred playerA := fun w => by unfold playerA; infer_instance
instance : DecidablePred playerB := fun w => by unfold playerB; infer_instance
instance : DecidablePred playerC := fun w => by unfold playerC; infer_instance

/-- 把一个世界打印成“谁把谁当朋友”的列表。 -/
def showWorld (w : Nat) : List (Nat × Nat) :=
  (List.range 3).flatMap fun x => (List.range 3).filterMap fun y =>
    if w.testBit (x * 3 + y) then some (x, y) else none

/-- 第一步（搜索）：找一个让玩家命题和本意不一致的世界。 -/
def findCounter (p q : Nat → Prop) [DecidablePred p] [DecidablePred q] : Option Nat :=
  (List.range 512).find? fun w => decide (p w) != decide (q w)

def report (name : String) (p : Nat → Prop) [DecidablePred p] : String :=
  match findCounter p ref with
  | none => s!"{name}: 在全部 512 个世界里都与本意一致"
  | some w =>
    let side := if decide (p w) then "你的命题成立，但本意不成立" else "本意成立，但你的命题不成立"
    s!"{name}: 找到漏洞世界 #{w}，朋友关系 = {showWorld w}，{side}"

#eval IO.println (report "玩家A" playerA)
#eval IO.println (report "玩家B" playerB)
#eval IO.println (report "玩家C" playerC)
