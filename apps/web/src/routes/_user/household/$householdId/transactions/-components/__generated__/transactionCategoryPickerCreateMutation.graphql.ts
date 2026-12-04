/**
 * @generated SignedSource<<fbf96de431f13701086a0307d3849ebd>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
import { FragmentRefs } from "relay-runtime";
export type TransactionCategoryType = "expense" | "income" | "investment" | "setup" | "transfer" | "%future added value";
export type CreateTransactionCategoryInput = {
  icon: string;
  name: string;
  type: TransactionCategoryType;
};
export type transactionCategoryPickerCreateMutation$variables = {
  input: CreateTransactionCategoryInput;
};
export type transactionCategoryPickerCreateMutation$data = {
  readonly createTransactionCategory: {
    readonly node: {
      readonly icon: string;
      readonly id: string;
      readonly name: string;
      readonly type: TransactionCategoryType;
      readonly " $fragmentSpreads": FragmentRefs<"transactionCategoryPickerFragment">;
    } | null | undefined;
  };
};
export type transactionCategoryPickerCreateMutation = {
  response: transactionCategoryPickerCreateMutation$data;
  variables: transactionCategoryPickerCreateMutation$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "input"
  }
],
v1 = [
  {
    "kind": "Variable",
    "name": "input",
    "variableName": "input"
  }
],
v2 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v3 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "name",
  "storageKey": null
},
v4 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "type",
  "storageKey": null
},
v5 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "icon",
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "transactionCategoryPickerCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*: any*/),
        "concreteType": "TransactionCategoryEdge",
        "kind": "LinkedField",
        "name": "createTransactionCategory",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TransactionCategory",
            "kind": "LinkedField",
            "name": "node",
            "plural": false,
            "selections": [
              (v2/*: any*/),
              (v3/*: any*/),
              (v4/*: any*/),
              (v5/*: any*/),
              {
                "kind": "InlineDataFragmentSpread",
                "name": "transactionCategoryPickerFragment",
                "selections": [
                  (v3/*: any*/),
                  (v5/*: any*/)
                ],
                "args": null,
                "argumentDefinitions": []
              }
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ],
    "type": "Mutation",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "transactionCategoryPickerCreateMutation",
    "selections": [
      {
        "alias": null,
        "args": (v1/*: any*/),
        "concreteType": "TransactionCategoryEdge",
        "kind": "LinkedField",
        "name": "createTransactionCategory",
        "plural": false,
        "selections": [
          {
            "alias": null,
            "args": null,
            "concreteType": "TransactionCategory",
            "kind": "LinkedField",
            "name": "node",
            "plural": false,
            "selections": [
              (v2/*: any*/),
              (v3/*: any*/),
              (v4/*: any*/),
              (v5/*: any*/)
            ],
            "storageKey": null
          }
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "612bfb17a21cbb28b0eb2928d2593174",
    "id": null,
    "metadata": {},
    "name": "transactionCategoryPickerCreateMutation",
    "operationKind": "mutation",
    "text": "mutation transactionCategoryPickerCreateMutation(\n  $input: CreateTransactionCategoryInput!\n) {\n  createTransactionCategory(input: $input) {\n    node {\n      id\n      name\n      type\n      icon\n      ...transactionCategoryPickerFragment\n    }\n  }\n}\n\nfragment transactionCategoryPickerFragment on TransactionCategory {\n  name\n  icon\n}\n"
  }
};
})();

(node as any).hash = "115baa1f4f00bfd4a961aa2cf4b152ae";

export default node;
