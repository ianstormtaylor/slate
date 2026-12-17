import {
  Converter,
  ReflectionKind,
  ReflectionFlag,
  ParameterReflection,
  TupleType,
  NamedTupleMember,
  SignatureReflection,
} from 'typedoc'

/** @param {import('typedoc-plugin-markdown').MarkdownApplication} app */
export function load(app) {
  app.converter.on(Converter.EVENT_RESOLVE_BEGIN, context => {
    for (const sig of context.project.getReflectionsByKind(
      ReflectionKind.SomeSignature
    )) {
      if (!(sig instanceof SignatureReflection)) continue
      const params = sig.parameters
      if (params?.length !== 1) continue
      const [only] = params
      if (!only.flags.isRest || !(only.type instanceof TupleType)) continue

      sig.parameters = only.type.elements.map((el, i) => {
        const named = el instanceof NamedTupleMember
        const p = new ParameterReflection(
          named ? el.name : `arg${i}`,
          ReflectionKind.Parameter,
          sig
        )
        p.type = named ? el.element : el
        if (named && el.isOptional) p.setFlag(ReflectionFlag.Optional)
        context.registerReflection(p, undefined)
        return p
      })

      context.project.removeReflection(only)
    }
  })
}
