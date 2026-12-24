#!/bin/bash
# Check which published packages have changes since their last published tag.
# Tag format: @scope/package-name_vX.Y.Z
# Each package is compared with the folder it had at the tag, so moving a package
# doesn't count as a change.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
# rush.json was in this folder before it moved to the repository root
OLD_RUSH_DIR="Astrolabe.TestTemplate"

# Read a rush.json on stdin and print package|folder|published, with folders relative to
# the repository root. $1 is the folder it came from (strips JSON5 comments respecting strings)
list_projects() {
    RUSH_DIR="$1" node -e "
const { posix } = require('path');
const text = require('fs').readFileSync(0, 'utf8');
// Strip comments while respecting string literals
let result = '', i = 0;
while (i < text.length) {
  if (text[i] === '\"') {
    let j = i + 1;
    while (j < text.length && text[j] !== '\"') {
      if (text[j] === '\\\\') j++;
      j++;
    }
    result += text.slice(i, j + 1);
    i = j + 1;
  } else if (text[i] === '/' && text[i+1] === '/') {
    while (i < text.length && text[i] !== '\n') i++;
  } else if (text[i] === '/' && text[i+1] === '*') {
    i += 2;
    while (i < text.length && !(text[i] === '*' && text[i+1] === '/')) i++;
    i += 2;
  } else {
    result += text[i++];
  }
}
// Remove trailing commas
result = result.replace(/,(\s*[}\]])/g, '\$1');
const data = JSON.parse(result);
for (const p of data.projects) {
  const folder = posix.join(process.env.RUSH_DIR, p.projectFolder);
  console.log([p.packageName, folder, !!(p.shouldPublish || p.versionPolicyName)].join('|'));
}
"
}

packages=$(list_projects . < "$REPO_ROOT/rush.json" | awk -F'|' '$3 == "true" { print $1 "|" $2 }')

# List a package's files that differ between a tag and HEAD
changed_since() {
    local tag=$1 pkg_name=$2 folder=$3 rush_dir=. rush_json=rush.json old_folder
    if ! git -C "$REPO_ROOT" cat-file -e "$tag:rush.json" 2>/dev/null; then
        rush_dir=$OLD_RUSH_DIR
        rush_json=$OLD_RUSH_DIR/rush.json
    fi
    old_folder=$(git -C "$REPO_ROOT" show "$tag:$rush_json" | list_projects "$rush_dir" | awk -F'|' -v pkg="$pkg_name" '$1 == pkg { print $2 }')
    if [ -n "$old_folder" ] && git -C "$REPO_ROOT" cat-file -e "$tag:$old_folder" 2>/dev/null; then
        git -C "$REPO_ROOT" diff --name-only "$tag:$old_folder" "HEAD:$folder"
    else
        git -C "$REPO_ROOT" ls-tree -r --name-only "HEAD:$folder"
    fi
}

# Find the most recent publish tag by date across all packages
latest_publish_tag=""
latest_publish_date=0

while IFS='|' read -r pkg_name project_folder; do
    tag_pattern="${pkg_name}_v*"
    tag=$(git -C "$REPO_ROOT" tag --list "$tag_pattern" --sort=-v:refname | head -1 || true)
    if [ -n "$tag" ]; then
        tag_date=$(git -C "$REPO_ROOT" log -1 --format=%ct "$tag" 2>/dev/null || echo 0)
        if [ "$tag_date" -gt "$latest_publish_date" ]; then
            latest_publish_date=$tag_date
            latest_publish_tag=$tag
        fi
    fi
done <<< "$packages"

if [ -z "$latest_publish_tag" ]; then
    echo "No publish tags found."
    exit 1
fi

tag_date_human=$(git -C "$REPO_ROOT" log -1 --format=%ci "$latest_publish_tag")
echo "Comparing against most recent publish: $latest_publish_tag ($tag_date_human)"
echo ""

changed_latest=()
changed_own=()
unchanged=()
no_tag=()

while IFS='|' read -r pkg_name project_folder; do
    # Find this package's own latest tag
    tag_pattern="${pkg_name}_v*"
    own_tag=$(git -C "$REPO_ROOT" tag --list "$tag_pattern" --sort=-v:refname | head -1 || true)
    if [ -n "$own_tag" ]; then
        version="${own_tag#${pkg_name}_v}"
    else
        version="(no tag)"
    fi

    # Check changes since latest publish across all packages
    changed_files_latest=$(changed_since "$latest_publish_tag" "$pkg_name" "$project_folder")

    if [ -n "$changed_files_latest" ]; then
        changed_latest+=("$pkg_name@$version|$changed_files_latest")
    elif [ -z "$own_tag" ]; then
        no_tag+=("$pkg_name ($project_folder)")
    else
        # Not changed since latest publish - check against own tag
        changed_files_own=$(changed_since "$own_tag" "$pkg_name" "$project_folder")
        if [ -n "$changed_files_own" ]; then
            changed_own+=("$pkg_name@$version|$changed_files_own")
        else
            unchanged+=("$pkg_name@$version")
        fi
    fi
done <<< "$packages"

if [ ${#changed_latest[@]} -gt 0 ]; then
    echo "=== Packages with changes since last publish ==="
    for item in "${changed_latest[@]}"; do
        header="${item%%|*}"
        files="${item#*|}"
        echo "  * $header"
        while IFS= read -r file; do
            echo "      - $file"
        done <<< "$files"
    done
    echo ""
fi

if [ ${#changed_own[@]} -gt 0 ]; then
    echo "=== Packages with changes since own release ==="
    for item in "${changed_own[@]}"; do
        header="${item%%|*}"
        files="${item#*|}"
        echo "  * $header"
        while IFS= read -r file; do
            echo "      - $file"
        done <<< "$files"
    done
    echo ""
fi

if [ ${#no_tag[@]} -gt 0 ]; then
    echo "=== Packages with no published tag ==="
    for item in "${no_tag[@]}"; do
        echo "  ? $item"
    done
    echo ""
fi

if [ ${#unchanged[@]} -gt 0 ]; then
    echo "=== Packages with no changes ==="
    for item in "${unchanged[@]}"; do
        echo "    $item"
    done
    echo ""
fi

echo "Summary: ${#changed_latest[@]} changed since last publish, ${#changed_own[@]} changed since own release, ${#unchanged[@]} unchanged, ${#no_tag[@]} no tag"
