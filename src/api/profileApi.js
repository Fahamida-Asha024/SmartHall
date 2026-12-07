
import { request } from "./apiClient";

export async function getMyProfile() {
  return request("/profile");
}

export async function updateMyProfile(data) {
  return request("/profile", {
    method: "PUT",
    body: data,
  });
}

export async function uploadMyProfilePicture(file) {
  const formData = new FormData();
  formData.append("picture", file);

  return request("/profile/picture", {
    method: "POST",
    body: formData,
  });
}
