<?php

namespace App\Support\Admin;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Saves an edited list (topics, monuments, committee members, …) in one go.
 *
 * Rows that carry the id of an existing child are updated, rows without one
 * are created, and existing children missing from the list are deleted.
 * Ids are only looked up inside the given relation, so an id belonging to
 * another conference is treated as a new row and can never be modified.
 */
class ListSync
{
    /**
     * @template TModel of Model
     *
     * @param  HasMany<TModel, *>  $relation
     * @param  array<array<string, mixed>>  $items
     * @param  callable(array<string, mixed>, int): array<string, mixed>  $attributes
     */
    public static function sync(HasMany $relation, array $items, callable $attributes): void
    {
        $existing = $relation->get()->keyBy('id');
        $kept = [];

        foreach (array_values($items) as $position => $item) {
            $values = $attributes($item, $position);
            $id = $item['id'] ?? null;

            if ($id !== null && $existing->has($id) && ! in_array($id, $kept, true)) {
                $existing->get($id)->update($values);
                $kept[] = $id;

                continue;
            }

            $kept[] = $relation->create($values)->getKey();
        }

        $existing->except($kept)->each->delete();
    }
}
