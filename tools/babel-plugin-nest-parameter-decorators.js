/**
 * Minimal Babel plugin for NestJS parameter decorators.
 *
 * Babel's legacy decorators plugin supports class/method/property
 * decorators but not parameter decorators. This plugin applies them the
 * same way TypeScript does:
 *
 *   ClassMethod(@Body() body)  ->  Body()(Class.prototype, 'method', 0)
 *   constructor(@Inject(T) t)  ->  Inject(T)(Class, undefined, 0)
 *
 * Decorator calls are inserted after the class statement, because with
 * Babel decorators the class itself becomes an expression assigned to a
 * `let` binding.
 */

module.exports = function nestParameterDecorators({ types: t }) {
  function resolveClassName(path) {
    const classDeclaration = path.findParent((parent) =>
      parent.isClassDeclaration(),
    );

    if (classDeclaration && classDeclaration.node.id) {
      return classDeclaration.node.id.name;
    }

    const declarator = path.findParent((parent) =>
      parent.isVariableDeclarator(),
    );

    if (declarator && t.isIdentifier(declarator.node.id)) {
      return declarator.node.id.name;
    }

    const assignment = path.findParent(
      (parent) =>
        parent.isAssignmentExpression() && t.isIdentifier(parent.node.left),
    );

    return assignment ? assignment.node.left.name : null;
  }

  function findInsertionTarget(path) {
    return path.findParent((parent) => {
      const container = parent.parentPath;
      return (
        container && (container.isProgram() || container.isBlockStatement())
      );
    });
  }

  return {
    visitor: {
      'ClassMethod|ClassPrivateMethod'(path) {
        const parameterDecorators = [];

        path.node.params.forEach((param, index) => {
          if (param.decorators && param.decorators.length > 0) {
            parameterDecorators.push({
              index,
              decorators: param.decorators,
            });
            param.decorators = null;
          }
        });

        if (parameterDecorators.length === 0) {
          return;
        }

        const className = resolveClassName(path);
        const target = findInsertionTarget(path);

        if (!className || !target) {
          throw path.buildCodeFrameError(
            'Cannot apply parameter decorators: class name was not found',
          );
        }

        const isConstructor = path.node.kind === 'constructor';
        const methodName = isConstructor
          ? null
          : path.node.key.name || path.node.key.value;

        const calls = [];

        for (const { index, decorators } of parameterDecorators) {
          for (const decorator of decorators) {
            const classReference = t.identifier(className);
            const decoratorTarget = isConstructor
              ? classReference
              : t.memberExpression(classReference, t.identifier('prototype'));

            const propertyKey = isConstructor
              ? t.unaryExpression('void', t.numericLiteral(0))
              : t.stringLiteral(methodName);

            calls.push(
              t.expressionStatement(
                t.callExpression(decorator.expression, [
                  decoratorTarget,
                  propertyKey,
                  t.numericLiteral(index),
                ]),
              ),
            );
          }
        }

        target.insertAfter(calls);
      },
    },
  };
};
