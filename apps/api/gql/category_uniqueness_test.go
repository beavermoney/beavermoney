package gql

import (
	"corgimoney.com/ent"
	"corgimoney.com/ent/transactioncategory"
	"testing"
)

func TestCategoryNamesAreUniquePerTypeAndHousehold(t *testing.T) {
	f := setupMemberFixture(t)
	ctx := memberCallCtx(f.client, f.adminUser.ID, f.household.ID)
	r := &mutationResolver{newMemberTestResolver(f.client)}
	expense, err := r.CreateTransactionCategory(ctx, ent.CreateTransactionCategoryInput{Name: "Interest", Type: transactioncategory.TypeExpense, Icon: ""})
	if err != nil {
		t.Fatal(err)
	}
	income, err := r.CreateTransactionCategory(ctx, ent.CreateTransactionCategoryInput{Name: "Interest", Type: transactioncategory.TypeIncome, Icon: ""})
	if err != nil {
		t.Fatal(err)
	}
	if expense.Node.ID == income.Node.ID {
		t.Fatal("different category types must have independent records")
	}
	if _, err := r.CreateTransactionCategory(ctx, ent.CreateTransactionCategoryInput{Name: "Interest", Type: transactioncategory.TypeExpense, Icon: ""}); !ent.IsConstraintError(err) {
		t.Fatalf("same type duplicate should fail with uniqueness constraint, got %v", err)
	}
	other, err := r.CreateTransactionCategory(ctx, ent.CreateTransactionCategoryInput{Name: "Other interest", Type: transactioncategory.TypeIncome, Icon: ""})
	if err != nil {
		t.Fatal(err)
	}
	name := "Interest"
	if _, err := r.UpdateTransactionCategory(ctx, other.Node.ID, ent.UpdateTransactionCategoryInput{Name: &name}); !ent.IsConstraintError(err) {
		t.Fatalf("renaming to duplicate in the same type should fail, got %v", err)
	}
	otherCtx := memberCallCtx(f.client, f.adminUser.ID, f.otherHousehold.ID)
	if _, err := r.CreateTransactionCategory(otherCtx, ent.CreateTransactionCategoryInput{Name: "Interest", Type: transactioncategory.TypeExpense, Icon: ""}); err != nil {
		t.Fatal(err)
	}
}
