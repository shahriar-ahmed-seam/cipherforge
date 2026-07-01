// ─── Sample C++ Programs ─────────────────────────────────────────────────────

export interface Sample {
  name: string;
  blurb: string;
  code: string;
}

export const SAMPLES: Sample[] = [
  {
    name: 'Two Sum',
    blurb: 'Hash map lookup',
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // read n and target
    int n, target;
    cin >> n >> target;
    vector<int> a(n);
    map<int, int> seen;   // value -> index
    for (int i = 0; i < n; i++) {
        cin >> a[i];
        int need = target - a[i];
        if (seen.count(need)) {
            cout << seen[need] << " " << i << endl;
            return 0;
        }
        seen[a[i]] = i;
    }
    cout << "no pair" << endl;
    return 0;
}
`,
  },
  {
    name: 'Sieve of Eratosthenes',
    blurb: 'Prime generation',
    code: `#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<bool> isComposite(n + 1, false);
    for (long i = 2; i * i <= n; i++) {
        if (!isComposite[i]) {
            for (long j = i * i; j <= n; j += i) {
                isComposite[j] = true;
            }
        }
    }
    for (int i = 2; i <= n; i++) {
        if (!isComposite[i]) cout << i << " ";
    }
    cout << endl;
    return 0;
}
`,
  },
  {
    name: 'DSU (Union-Find)',
    blurb: 'Struct + path compression',
    code: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> parent;
    DSU(int n) : parent(n) {
        for (int i = 0; i < n; i++) parent[i] = i;
    }
    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }
    void unite(int a, int b) {
        parent[find(a)] = find(b);
    }
};

int main() {
    DSU dsu(5);
    dsu.unite(0, 1);
    dsu.unite(3, 4);
    cout << (dsu.find(0) == dsu.find(1)) << endl;
    return 0;
}
`,
  },
];
