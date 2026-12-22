from django.urls import path
from django.contrib.auth.views import LogoutView
from training import views, equipment, measurements

urlpatterns = [
    path("", views.home),
    path("api/", views.api),
    path("api/machines/", equipment.create_machine),
    path("api/measurements/", measurements.save),
    path("measurements/<str:day>/", measurements.image),
    path("photos/<int:pk>/", equipment.photo),
    path("gym-photos/<slug:key>/", equipment.gym_photo),
    path("login/", views.signin),
    path("logout/", LogoutView.as_view()),
    path("health/", views.health),
    path("sw.js", views.worker),
    path("offline/", views.offline_shell),
]
