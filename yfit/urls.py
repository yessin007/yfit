from django.urls import path
from django.contrib.auth.views import LogoutView
from training import views, equipment, measurements, admin_dashboard

urlpatterns = [
    path("", views.home),
    path("api/", views.api),
    path("api/machines/", equipment.create_machine),
    path("api/measurements/", measurements.save),
    path("measurements/<str:day>/", measurements.image),
    path("photos/<int:pk>/", equipment.photo),
    path("login/", views.signin),
    path("register/", views.register),
    path("manage/", admin_dashboard.dashboard),
    path("manage/<int:pk>/password/", admin_dashboard.change_password),
    path("manage/<int:pk>/delete/", admin_dashboard.delete_user),
    path("logout/", LogoutView.as_view()),
    path("health/", views.health),
    path("sw.js", views.worker),
    path("offline/", views.offline_shell),
]
