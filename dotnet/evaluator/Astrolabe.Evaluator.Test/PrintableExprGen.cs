using FsCheck;
using FsCheck.Fluent;

namespace Astrolabe.Evaluator.Test;

/// <summary>
/// Generates expressions in the shape the parser produces, so that Print -> Parse
/// should give back a structurally identical expression. Unlike <see cref="ExprGen"/>
/// it only uses real operators, valid identifiers and literals the parser can produce
/// (no negative numbers, no doubles, no ArrayValue/ObjectValue literals).
/// </summary>
public static class PrintableExprGen
{
    private static readonly Gen<string> GenIdent = Gen.Elements("a", "b", "x", "y", "items");

    private static readonly Gen<string> GenStringLit =
        Gen.Elements("", "hello", "a b", "quote\"d", "back\\slash", "line\nbreak", "{brace}");

    private static readonly Gen<EvalExpr> GenTerm = Gen.OneOf(
        Gen.Constant<EvalExpr>(ValueExpr.Null),
        Gen.Constant<EvalExpr>(ValueExpr.True),
        Gen.Constant<EvalExpr>(ValueExpr.False),
        Gen.Choose(0, 1000).Select(EvalExpr (i) => new ValueExpr(i)),
        GenStringLit.Select(EvalExpr (s) => new ValueExpr(s)),
        GenIdent.Select(EvalExpr (s) => new VarExpr(s)),
        GenIdent.Select(EvalExpr (s) => new PropertyExpr(s))
    );

    private static readonly Gen<string> GenBinaryOp = Gen.Elements(
        "+", "-", "*", "/", "%", "=", "!=", "<", "<=", ">", ">=", "and", "or", "??"
    );

    private static Gen<EvalExpr> GenNode(int size)
    {
        if (size <= 0)
            return GenTerm;
        var sub = GenNode(size / 2);
        var smallList = Gen.Choose(0, 3).SelectMany(n => sub.ListOf(n));

        return Gen.Frequency(
            (3, GenTerm),
            (6, GenBinaryOp.SelectMany(op => sub.Two().Select(EvalExpr (t) => new CallExpr(op, [t.Item1, t.Item2])))),
            // A number next to '.' lexes as a decimal (e.g. "1.b", "x.2"), so keep them apart
            (2, sub.Two().Where(t => SafeDotOperands(t.Item1, t.Item2)).Select(EvalExpr (t) => new CallExpr(".", [t.Item1, t.Item2]))),
            (2, sub.Three().Select(EvalExpr (t) => new CallExpr("?", [t.Item1, t.Item2, t.Item3]))),
            (2, sub.Two().Select(EvalExpr (t) => new CallExpr("[", [t.Item1, t.Item2]))),
            (1, sub.Select(EvalExpr (e) => new CallExpr("!", [e]))),
            (1, sub.Select(EvalExpr (e) => new CallExpr("-", [new ValueExpr(0), e]))),
            (1, Gen.Elements("f", "sum").SelectMany(f => smallList.Select(EvalExpr (args) => new CallExpr(f, args)))),
            (1, smallList.Select(EvalExpr (vals) => new ArrayExpr(vals))),
            (1, Gen.Choose(0, 2).SelectMany(n => GenIdent.SelectMany(k => sub.Select(v => (k, v))).ListOf(n))
                .Select(EvalExpr (kvs) => new CallExpr("object",
                    kvs.SelectMany(kv => new EvalExpr[] { new ValueExpr(kv.k), kv.v }).ToList()))),
            (3, GenIdent.SelectMany(v => sub.Select(e => (new VarExpr(v), e)))
                .NonEmptyListOf()
                .SelectMany(vars => sub.Select(EvalExpr (body) => new LetExpr(vars.Take(2).ToList(), body)))),
            (2, GenIdent.SelectMany(v => sub.Select(EvalExpr (body) => new LambdaExpr(v, body))))
        );
    }

    private static bool SafeDotOperands(EvalExpr left, EvalExpr right) =>
        !char.IsDigit(left.Print()[^1]) && !char.IsDigit(right.Print()[0]);

    public static readonly Gen<EvalExpr> EvalExpr = Gen.Sized(s => GenNode(Math.Min(s, 16)));
}
