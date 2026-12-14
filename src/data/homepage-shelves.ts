import tertiaryCover from '@/assets/tertiary-cover.jpg.asset.json';

export const homepageClassNames: Record<string, string> = {
  '/baby.html': 'Baby Class', '/middle.html': 'Middle Class', '/top.html': 'Top Class',
  '/p1.html': 'Primary One', '/p2.html': 'Primary Two', '/p3.html': 'Primary Three',
  '/p4.html': 'Primary Four', '/p5.html': 'Primary Five', '/p6.html': 'Primary Six', '/p7.html': 'Primary Seven',
  '/s1.html': 'Senior One', '/s2.html': 'Senior Two', '/s3.html': 'Senior Three',
  '/s4.html': 'Senior Four', '/s5.html': 'Senior Five', '/s6.html': 'Senior Six',
  '/more/tertiary': 'Tertiary',
};

/** Phone shelves: nursery, lower primary, upper primary, O-level, then A-level and tertiary. Class order is preserved. */
export const homepageShelves = [
  [["/baby.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/4a8f59ac-70b0-4b67-a446-6b7b2354f38b/38b562de7a703721.webp"], ["/middle.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/96a1ed9e-511b-4e80-8a3f-afed89fb7208/2678aa3269d5d22e.webp"], ["/top.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/7e26bf2a-53d2-4bdd-8224-a668e5cebc28/dd24d997e9aee484.webp"]],
  [["/p1.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/7b18bb0f-3b42-4434-9dbf-fc51c185e250/0271635f1512f556.webp"], ["/p2.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/2d975add-9d8c-477f-9542-053c49a5c9fc/5527700303a747d5.webp"], ["/p3.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/0939b2cb-c734-4dc0-be29-466a58017d40/c2900bc4d7e37bc5.webp"]],
  [["/p4.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e88ccaef-63fe-4698-a8ac-1d5f1e2d444d/da6221f3c776f0f8.webp"], ["/p5.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/d99bf6d0-ff35-4ae3-8b59-3661c5c84d07/c86e0acf9527203d.webp"], ["/p6.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/20b84f31-b336-42be-a361-677621dc45a7/54979b9228e9fc98.webp"], ["/p7.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/48d8383c-00e9-45fb-8db1-abf8912a5be7/0454f10b5fb7c5b9.webp"]],
  [["/s1.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/c3bb0dbf-f22d-4dc7-9872-e22c282e2cc4/61675a875aa48282.webp"], ["/s2.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/491dd9f2-faaa-426a-b588-c1c169a4d740/9ea5ba1229bdd3ef.webp"], ["/s3.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/e2887d08-c81e-4fa9-a29b-48e492102e0a/34f4506bd2d50838.webp"], ["/s4.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/3b228571-bbb7-495c-8283-e6c341ad3320/b273348d381d8742.webp"]],
  [["/s5.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/c86ece9d-f377-46cc-bb09-d1b9b3b96926/02b5601e14c8cb37.webp"], ["/s6.html", "https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/009bb24f-e341-45a7-8f1c-0a552d24a874/591680e28cf5e2a0.webp"], ['/more/tertiary', tertiaryCover.url]],
];
